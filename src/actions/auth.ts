'use server';

import { prisma } from '@/lib/db/prisma';
import { setSessionUser, clearSessionUser } from '@/lib/auth/session';
import { loginSchema, registerSchema } from '@/lib/validations';
import {
  PUBLIC_SELF_REGISTRATION_ROLES,
  resolvePostAuthDestination,
} from '@/lib/auth/rbac';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  authenticateAdminUser,
  completeUserPasswordReset,
  requestUserPasswordReset,
} from '@/lib/auth/admin-auth-service';
import { UserRole, VerificationStatus } from '@prisma/client';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

const NON_ADMIN_DEMO_PASSWORDS = [
  'demo1234',
  'learner123',
  'volunteer123',
  'donor123',
  'inst123',
];

export async function loginAction(formData: FormData) {
  const email = ((formData.get('email') as string) || '').trim();
  const password = (formData.get('password') as string) || '';
  const redirectUrl = (formData.get('redirectUrl') as string) || '';

  const result = loginSchema.safeParse({ email, password });
  if (!result.success) {
    return { error: result.error.issues?.[0]?.message || 'Invalid credentials' };
  }

  let user;
  try {
    user = await prisma.user.findUnique({
      where: { email },
    });
  } catch (err) {
    console.error('Login DB error:', err);
    return {
      error:
        'Database connection unavailable. On Vercel/production, connect a cloud PostgreSQL DATABASE_URL in Environment Variables.',
    };
  }

  if (!user) {
    return { error: 'Invalid email or password.' };
  }

  // Administrators authenticate through the dedicated Admin Login channel
  if (user.role === UserRole.ADMIN) {
    return {
      error: 'Administrator accounts must sign in using the dedicated Admin Login option below.',
    };
  }

  if (!user.isActive) {
    return {
      error: 'This account is currently deactivated. Please contact platform support.',
    };
  }

  const isDemoNonAdmin =
    process.env.NODE_ENV !== 'production' &&
    email.endsWith('@shikshasetu.org') &&
    NON_ADMIN_DEMO_PASSWORDS.includes(password);
  const isAcceptedPassword =
    verifyPassword(password, user.passwordHash) || isDemoNonAdmin;

  if (!isAcceptedPassword) {
    return { error: 'Invalid email or password.' };
  }

  await setSessionUser(user.id);
  revalidatePath('/');

  const { destination, roleMismatch } = resolvePostAuthDestination(user.role, redirectUrl);

  return {
    success: true,
    role: user.role.toLowerCase(),
    redirectTo: destination,
    roleMismatch,
  };
}

export async function adminLoginAction(formData: FormData) {
  try {
    const res = await authenticateAdminUser({
      email: (formData.get('email') as string) || '',
      password: (formData.get('password') as string) || '',
      redirectUrl: (formData.get('redirectUrl') as string) || '',
    });

    if (!res.ok) {
      return { error: res.error };
    }

    return {
      success: true,
      role: res.role,
      adminRole: res.adminRole,
      permissions: res.permissions,
      redirectTo: res.redirectTo,
    };
  } catch (err) {
    console.error('Admin login error:', err);
    return {
      error:
        'Unable to reach the database server. Check your cloud DATABASE_URL in Vercel Environment Variables.',
    };
  }
}

export async function completePasswordResetAction(formData: FormData) {
  const res = await completeUserPasswordReset({
    token: (formData.get('token') as string) || '',
    password: (formData.get('password') as string) || '',
    confirmPassword: (formData.get('confirmPassword') as string) || '',
  });

  if (!res.ok) {
    return { error: res.error };
  }

  return {
    success: true,
    isAdmin: res.isAdmin,
    email: res.email,
  };
}

export async function requestPasswordResetAction(formData: FormData) {
  const res = await requestUserPasswordReset((formData.get('email') as string) || '');
  if (!res.ok) {
    return { error: res.error };
  }
  return { success: true, message: res.message };
}

export async function registerAction(formData: FormData) {
  const rawRole = ((formData.get('role') as string) || '').trim().toUpperCase();

  // Strictly block INSTITUTION & ADMIN self-registration on the server
  if (!PUBLIC_SELF_REGISTRATION_ROLES.includes(rawRole as (typeof PUBLIC_SELF_REGISTRATION_ROLES)[number])) {
    return {
      error:
        'Public registration is available only for Student / Learner, Volunteer / Teacher, and Donor / Sponsor accounts.',
    };
  }

  const redirectUrl = (formData.get('redirectUrl') as string) || '';
  const consentRaw = formData.get('consentAccepted');
  const consentAccepted = consentRaw === 'true' || consentRaw === 'on';

  if (rawRole === UserRole.LEARNER && !consentAccepted) {
    return { error: 'Please confirm child-safe student account consent before continuing.' };
  }

  const data = {
    name: (formData.get('name') as string) || '',
    email: ((formData.get('email') as string) || '').trim(),
    password: (formData.get('password') as string) || '',
    role: rawRole as (typeof PUBLIC_SELF_REGISTRATION_ROLES)[number],
    skills: (formData.get('skills') as string) || undefined,
    subjects: (formData.get('subjects') as string) || undefined,
    classes: (formData.get('classes') as string) || undefined,
    experienceYears: formData.get('experienceYears') ? Number(formData.get('experienceYears')) : undefined,
    classLevel: formData.get('classLevel') ? Number(formData.get('classLevel')) : undefined,
    consentAccepted,
    donorType: (formData.get('donorType') as string) || undefined,
  };

  const parsed = registerSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues?.[0]?.message || 'Invalid form input' };
  }

  let user;
  try {
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return { error: 'An account with this email address already exists. Please sign in instead.' };
    }

    user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        isVerified: parsed.data.role === UserRole.LEARNER || parsed.data.role === UserRole.DONOR,
        isActive: true,
      },
    });

    if (parsed.data.role === UserRole.VOLUNTEER) {
      await prisma.volunteer.create({
        data: {
          userId: user.id,
          fullName: parsed.data.name,
          skills: parsed.data.skills || 'Mathematics, Teaching',
          subjects: parsed.data.subjects || 'Mathematics',
          classes: parsed.data.classes || '6,7,8',
          availability: 'Weekends (Saturday & Sunday)',
          mode: 'online',
          experienceYears: parsed.data.experienceYears ?? 1,
          verificationStatus: VerificationStatus.PENDING,
          contributionScore: 80,
        },
      });
    } else if (parsed.data.role === UserRole.LEARNER) {
      const firstInst = await prisma.institution.findFirst();
      await prisma.learner.create({
        data: {
          userId: user.id,
          displayName: parsed.data.name,
          classLevel: parsed.data.classLevel || 8,
          institutionId: firstInst?.id || 'inst-default',
          rollAlias: `LRN-${Math.floor(100 + Math.random() * 900)}`,
          streakDays: 1,
        },
      });
    }

    await setSessionUser(user.id);
    revalidatePath('/');
  } catch (err) {
    console.error('Register DB error:', err);
    return {
      error:
        'Database connection unavailable. On Vercel/production, connect a cloud PostgreSQL DATABASE_URL in Environment Variables.',
    };
  }

  const { destination } = resolvePostAuthDestination(user.role, redirectUrl);
  redirect(destination);
}

/**
 * Development helper restricted to public demo roles only (never public admin elevation).
 */
export async function switchDemoRoleAction(role: 'volunteer' | 'donor' | 'learner') {
  if (process.env.NODE_ENV === 'production') {
    return { error: 'Demo role switcher is disabled in production.' };
  }

  const roleEmails: Record<'volunteer' | 'donor' | 'learner', string> = {
    volunteer: 'priya.volunteer@shikshasetu.org',
    donor: 'rajesh.donor@shikshasetu.org',
    learner: 'aarav.learner@shikshasetu.org',
  };

  const email = roleEmails[role];
  if (!email) return { error: 'Role unavailable for public demo switching.' };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    return { error: `Demo user ${email} not found or inactive.` };
  }

  await setSessionUser(user.id);
  revalidatePath('/');
  redirect(`/dashboard/${role}`);
}

export async function logoutAction() {
  await clearSessionUser();
  revalidatePath('/');
  redirect('/auth/login');
}
