import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { verifyFirebaseIdToken } from '@/lib/firebase/server-auth';
import { revalidatePath } from 'next/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const idToken = typeof body?.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      return NextResponse.json({ error: 'Firebase ID token is required.' }, { status: 400 });
    }

    let verified;
    try {
      verified = await verifyFirebaseIdToken(idToken);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Invalid Firebase token.' },
        { status: 401 }
      );
    }

    if (!verified.emailVerified) {
      return NextResponse.json({
        success: true,
        emailVerified: false,
      });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ firebaseUid: verified.uid }, { email: verified.email }],
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Account record not found.' }, { status: 404 });
    }

    const updateKycEligible =
      user.role === UserRole.LEARNER || user.role === UserRole.DONOR;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        firebaseUid: user.firebaseUid || verified.uid,
        ...(updateKycEligible ? { isVerified: true } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'EMAIL_VERIFIED_VIA_FIREBASE',
        entityType: 'UserAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: verified.email }),
      },
    });

    revalidatePath('/dashboard');
    return NextResponse.json({
      success: true,
      emailVerified: true,
    });
  } catch (err) {
    console.error('Verify email sync error:', err);
    return NextResponse.json({ error: 'Unable to sync email verification status.' }, { status: 500 });
  }
}
