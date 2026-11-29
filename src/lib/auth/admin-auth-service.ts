import { prisma } from '@/lib/db/prisma';
import { setSessionUser } from '@/lib/auth/session';
import { loginSchema } from '@/lib/validations';
import { resolvePostAuthDestination } from '@/lib/auth/rbac';
import {
  hashPassword,
  verifyPassword,
  isPendingPasswordSetup,
  hashOneTimeResetToken,
  generateOneTimeResetToken,
} from '@/lib/auth/password';
import { sendNotification } from '@/lib/notifications/service';
import { isSuperAdminRole, parseAdminPermissions } from '@/lib/admin/permissions';
import { UserRole } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function authenticateAdminUser({
  email,
  password,
  redirectUrl = '',
}: {
  email: string;
  password: string;
  redirectUrl?: string;
}) {
  const cleanEmail = (email || '').trim();
  const parsed = loginSchema.safeParse({ email: cleanEmail, password: password || '' });
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400,
      error: parsed.error.issues?.[0]?.message || 'Invalid administrator credentials.',
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (!user) {
    return { ok: false as const, status: 401, error: 'Invalid admin email or password.' };
  }

  if (isPendingPasswordSetup(user.passwordHash)) {
    return {
      ok: false as const,
      status: 403,
      error:
        'Password setup is pending for this admin invitation. Please complete password setup via your invitation link first.',
    };
  }

  if (!verifyPassword(password, user.passwordHash)) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'ADMIN_LOGIN_FAILED_PASSWORD',
        entityType: 'AdminAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email, role: user.role }),
      },
    });
    return { ok: false as const, status: 401, error: 'Invalid admin email or password.' };
  }

  // Strictly block Student, Volunteer, Donor, and Institution accounts from Admin Portal access
  if (user.role !== UserRole.ADMIN || !user.adminRole) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'ADMIN_LOGIN_DENIED_NON_ADMIN',
        entityType: 'AdminAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email, actualRole: user.role }),
      },
    });
    return {
      ok: false as const,
      status: 403,
      error:
        'Access denied. Only authorized administrator accounts may sign in to the Admin Portal.',
    };
  }

  if (!user.isActive) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'ADMIN_LOGIN_DENIED_INACTIVE',
        entityType: 'AdminAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email, adminRole: user.adminRole }),
      },
    });
    return {
      ok: false as const,
      status: 403,
      error:
        'This administrator account is currently deactivated. Contact a Super Admin to restore access.',
    };
  }

  const permissions = parseAdminPermissions(user.adminPermissionsJson, user.adminRole);
  if (!isSuperAdminRole(user.adminRole) && permissions.length === 0) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'ADMIN_LOGIN_DENIED_NO_PERMISSIONS',
        entityType: 'AdminAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email, adminRole: user.adminRole }),
      },
    });
    return {
      ok: false as const,
      status: 403,
      error:
        'No module permissions are assigned to this administrator account. Contact a Super Admin.',
    };
  }

  await setSessionUser(user.id);

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: 'ADMIN_LOGIN_SUCCESS',
      entityType: 'AdminAuth',
      entityId: user.id,
      detailsJson: JSON.stringify({
        email: user.email,
        adminRole: user.adminRole,
        permissionsCount: permissions.length,
      }),
    },
  });

  revalidatePath('/');

  const { destination } = resolvePostAuthDestination(UserRole.ADMIN, redirectUrl);

  return {
    ok: true as const,
    status: 200,
    role: 'admin' as const,
    adminRole: user.adminRole,
    permissions,
    redirectTo: destination,
  };
}

export async function completeUserPasswordReset({
  token,
  password,
  confirmPassword,
}: {
  token: string;
  password: string;
  confirmPassword: string;
}) {
  const cleanToken = (token || '').trim();
  if (!cleanToken || cleanToken.length < 8) {
    return { ok: false as const, error: 'Please provide a valid invitation or recovery token.' };
  }
  if (!password || password.length < 8) {
    return { ok: false as const, error: 'Password must contain at least 8 characters.' };
  }
  if (password !== confirmPassword) {
    return { ok: false as const, error: 'Passwords do not match. Please re-enter.' };
  }

  const tokenHash = hashOneTimeResetToken(cleanToken);
  const user = await prisma.user.findFirst({
    where: { passwordResetTokenHash: tokenHash },
  });

  if (!user) {
    return { ok: false as const, error: 'Invalid or already used recovery token.' };
  }
  if (!user.passwordResetExpiresAt || user.passwordResetExpiresAt <= new Date()) {
    return {
      ok: false as const,
      error: 'This setup or recovery token has expired. Request a new link from Super Admin.',
    };
  }
  if (!user.isActive) {
    return {
      ok: false as const,
      error: 'This account is currently deactivated and cannot reset its password.',
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashPassword(password),
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      isVerified: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action:
        user.role === UserRole.ADMIN
          ? 'ADMIN_PASSWORD_SETUP_COMPLETED'
          : 'USER_PASSWORD_RESET_COMPLETED',
      entityType: user.role === UserRole.ADMIN ? 'AdminUser' : 'User',
      entityId: user.id,
      detailsJson: JSON.stringify({ email: user.email }),
    },
  });

  revalidatePath('/dashboard/admin');

  return {
    ok: true as const,
    isAdmin: user.role === UserRole.ADMIN,
    email: user.email,
  };
}

/**
 * Issues a 30-minute recovery token for eligible non-admin active accounts.
 * Admin recovery is intentionally restricted to Super Admin governance flows.
 * Always returns an enumeration-safe generic success message.
 */
export async function requestUserPasswordReset(email: string) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false as const,
      error: 'Please provide a valid registered email address.',
    };
  }

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });

  if (user && user.isActive && user.role !== UserRole.ADMIN) {
    const { rawToken, tokenHash } = generateOneTimeResetToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: expiresAt,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'USER_PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email, role: user.role }),
      },
    });

    await sendNotification({
      userId: user.id,
      title: 'Password Recovery Token Issued',
      message: 'A 30-minute one-time password recovery token was requested for your account.',
      link: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
    });

    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[AUTH] Password reset link generated for ${user.email}: /auth/reset-password?token=${rawToken}`
      );
    }
  } else if (user && user.role === UserRole.ADMIN) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'ADMIN_PUBLIC_RESET_BLOCKED',
        entityType: 'AdminAuth',
        entityId: user.id,
        detailsJson: JSON.stringify({ email: user.email }),
      },
    });
  }

  return {
    ok: true as const,
    message:
      'If an eligible account exists for this email, recovery instructions have been issued. Administrator accounts must request recovery from the Super Admin.',
  };
}
