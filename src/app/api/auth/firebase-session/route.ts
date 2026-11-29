import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { UserRole, VerificationStatus } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { setSessionUser } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';
import {
  PUBLIC_SELF_REGISTRATION_ROLES,
  resolvePostAuthDestination,
} from '@/lib/auth/rbac';
import { verifyFirebaseIdToken } from '@/lib/firebase/server-auth';
import { revalidatePath } from 'next/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const idToken = typeof body?.idToken === 'string' ? body.idToken.trim() : '';
    const mode = body?.mode === 'register' ? 'register' : 'login';
    const rawRole = typeof body?.role === 'string' ? body.role.trim().toUpperCase() : '';
    const redirectUrl = typeof body?.redirectUrl === 'string' ? body.redirectUrl : '';

    if (!idToken) {
      return NextResponse.json({ error: 'Firebase ID token is required.' }, { status: 400 });
    }

    let verified;
    try {
      verified = await verifyFirebaseIdToken(idToken);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Invalid Firebase ID token.' },
        { status: 401 }
      );
    }

    // Lookup existing account by Firebase UID first, then verified email
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { firebaseUid: verified.uid },
          ...(verified.emailVerified ? [{ email: verified.email }] : []),
        ],
      },
    });

    if (user) {
      // Security: Never allow Administrator portal login via public social/Firebase shortcut
      if (user.role === UserRole.ADMIN) {
        await prisma.auditLog.create({
          data: {
            userId: user.id,
            action: 'ADMIN_FIREBASE_LOGIN_BLOCKED',
            entityType: 'AdminAuth',
            entityId: user.id,
            detailsJson: JSON.stringify({
              email: verified.email,
              provider: verified.signInProvider,
            }),
          },
        });
        return NextResponse.json(
          {
            error:
              'Administrator accounts must sign in using the dedicated Admin Login option below.',
          },
          { status: 403 }
        );
      }

      if (!user.isActive) {
        return NextResponse.json(
          { error: 'This account is currently deactivated. Please contact support.' },
          { status: 403 }
        );
      }

      const shouldUpdateVerification =
        verified.emailVerified &&
        !user.isVerified &&
        (user.role === UserRole.LEARNER || user.role === UserRole.DONOR);

      if (
        !user.firebaseUid ||
        (!user.avatar && verified.picture) ||
        shouldUpdateVerification
      ) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            firebaseUid: user.firebaseUid || verified.uid,
            avatar: user.avatar || verified.picture || undefined,
            isVerified: shouldUpdateVerification ? true : user.isVerified,
          },
        });
      }

      await setSessionUser(user.id);

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'FIREBASE_SESSION_AUTHENTICATED',
          entityType: 'UserAuth',
          entityId: user.id,
          detailsJson: JSON.stringify({
            provider: verified.signInProvider,
            emailVerified: verified.emailVerified,
          }),
        },
      });

      revalidatePath('/');
      const { destination, roleMismatch } = resolvePostAuthDestination(user.role, redirectUrl);

      return NextResponse.json({
        success: true,
        emailVerified: verified.emailVerified,
        role: user.role.toLowerCase(),
        redirectTo: destination,
        roleMismatch,
      });
    }

    // Check unlinked account with unverified email conflict
    const unverifiedEmailMatch = await prisma.user.findUnique({
      where: { email: verified.email },
    });
    if (unverifiedEmailMatch) {
      return NextResponse.json(
        {
          error:
            'An account with this email already exists. Please verify your email address or sign in with your password.',
        },
        { status: 409 }
      );
    }

    // First-time Google/Firebase sign-in from /auth/login without chosen public role
    if (mode === 'login' && !rawRole) {
      return NextResponse.json({
        needsRoleSelection: true,
        email: verified.email,
        name: verified.name,
        emailVerified: verified.emailVerified,
      });
    }

    // Strict public role enforcement: NEVER allow ADMIN or INSTITUTION self-registration
    if (
      !PUBLIC_SELF_REGISTRATION_ROLES.includes(
        rawRole as (typeof PUBLIC_SELF_REGISTRATION_ROLES)[number]
      )
    ) {
      await prisma.auditLog.create({
        data: {
          action: 'PUBLIC_ROLE_ESCALATION_BLOCKED',
          entityType: 'Security',
          entityId: verified.uid,
          detailsJson: JSON.stringify({
            email: verified.email,
            attemptedRole: rawRole || 'NONE',
          }),
        },
      });
      return NextResponse.json(
        {
          error:
            'Public registration is permitted only for Student / Learner, Volunteer / Teacher, and Donor / Sponsor roles.',
        },
        { status: 403 }
      );
    }

    const chosenRole = rawRole as (typeof PUBLIC_SELF_REGISTRATION_ROLES)[number];
    const consentAccepted = body?.consentAccepted !== false;
    if (chosenRole === UserRole.LEARNER && !consentAccepted) {
      return NextResponse.json(
        { error: 'Please confirm child-safe student account consent before continuing.' },
        { status: 400 }
      );
    }

    const displayName =
      typeof body?.name === 'string' && body.name.trim().length >= 2
        ? body.name.trim()
        : verified.name;

    const createdUser = await prisma.$transaction(async (tx) => {
      const randomSecret = crypto.randomBytes(24).toString('hex');
      const newUser = await tx.user.create({
        data: {
          name: displayName,
          email: verified.email,
          firebaseUid: verified.uid,
          avatar: verified.picture,
          passwordHash: hashPassword(randomSecret),
          role: chosenRole,
          isVerified:
            verified.emailVerified &&
            (chosenRole === UserRole.LEARNER || chosenRole === UserRole.DONOR),
          isActive: true,
        },
      });

      if (chosenRole === UserRole.VOLUNTEER) {
        await tx.volunteer.create({
          data: {
            userId: newUser.id,
            fullName: displayName,
            skills:
              typeof body?.skills === 'string' && body.skills.trim()
                ? body.skills.trim()
                : 'Mathematics, Teaching',
            subjects:
              typeof body?.subjects === 'string' && body.subjects.trim()
                ? body.subjects.trim()
                : 'Mathematics',
            classes:
              typeof body?.classes === 'string' && body.classes.trim()
                ? body.classes.trim()
                : '6,7,8',
            availability: 'Weekends (Saturday & Sunday)',
            mode: 'online',
            experienceYears: Number(body?.experienceYears ?? 1) || 1,
            verificationStatus: VerificationStatus.PENDING,
            contributionScore: 80,
          },
        });
      } else if (chosenRole === UserRole.LEARNER) {
        const firstInst = await tx.institution.findFirst();
        const classLevel = Math.min(10, Math.max(6, Number(body?.classLevel ?? 8) || 8));
        await tx.learner.create({
          data: {
            userId: newUser.id,
            displayName,
            classLevel,
            institutionId: firstInst?.id || 'inst-default',
            rollAlias: `LRN-${Math.floor(100 + Math.random() * 900)}`,
            streakDays: 1,
          },
        });
      }

      return newUser;
    });

    await setSessionUser(createdUser.id);

    await prisma.auditLog.create({
      data: {
        userId: createdUser.id,
        action: 'FIREBASE_ACCOUNT_REGISTERED',
        entityType: 'UserAuth',
        entityId: createdUser.id,
        detailsJson: JSON.stringify({
          role: createdUser.role,
          provider: verified.signInProvider,
          emailVerified: verified.emailVerified,
        }),
      },
    });

    revalidatePath('/');
    const { destination } = resolvePostAuthDestination(createdUser.role, redirectUrl);

    return NextResponse.json(
      {
        success: true,
        emailVerified: verified.emailVerified,
        requiresEmailVerification:
          !verified.emailVerified && verified.signInProvider === 'password',
        role: createdUser.role.toLowerCase(),
        redirectTo: destination,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Firebase session route error:', err);
    return NextResponse.json(
      { error: 'Unable to verify Firebase session.' },
      { status: 500 }
    );
  }
}
