import { prisma } from '@/lib/db/prisma';
import { AuthSessionUser } from '@/lib/auth/session';
import {
  createLockedPendingHash,
  generateOneTimeResetToken,
  isPendingPasswordSetup,
} from '@/lib/auth/password';
import {
  AdminModuleId,
  isAssignableAdminRole,
  isSuperAdminRole,
  parseAdminPermissions,
  sanitizeAssignablePermissions,
} from '@/lib/admin/permissions';
import { sendNotification } from '@/lib/notifications/service';
import { UserRole } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export interface SafeAdminAccountDto {
  id: string;
  name: string;
  email: string;
  adminRole: string;
  permissions: AdminModuleId[];
  isActive: boolean;
  isVerified: boolean;
  pendingPasswordSetup: boolean;
  createdByAdminId: string | null;
  createdAt: string;
  passwordResetExpiresAt: string | null;
}

export function serializeSafeAdminAccount(user: {
  id: string;
  name: string;
  email: string;
  adminRole: string | null;
  adminPermissionsJson: string;
  isActive: boolean;
  isVerified: boolean;
  passwordHash: string;
  createdByAdminId: string | null;
  createdAt: Date;
  passwordResetExpiresAt: Date | null;
}): SafeAdminAccountDto {
  const adminRole = user.adminRole || 'ADMIN';
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    adminRole,
    permissions: parseAdminPermissions(user.adminPermissionsJson, adminRole),
    isActive: user.isActive,
    isVerified: user.isVerified,
    pendingPasswordSetup: isPendingPasswordSetup(user.passwordHash),
    createdByAdminId: user.createdByAdminId,
    createdAt: user.createdAt.toISOString(),
    passwordResetExpiresAt: user.passwordResetExpiresAt
      ? user.passwordResetExpiresAt.toISOString()
      : null,
  };
}

export async function listManagedAdminAccounts(actor: AuthSessionUser) {
  if (!isSuperAdminRole(actor.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Forbidden: Only Super Admin can list administrator accounts.',
    };
  }

  const admins = await prisma.user.findMany({
    where: { role: UserRole.ADMIN },
    orderBy: [{ createdAt: 'asc' }],
  });

  return {
    ok: true as const,
    status: 200,
    admins: admins.map(serializeSafeAdminAccount),
  };
}

export async function createManagedAdminAccount(
  actor: AuthSessionUser,
  input: {
    name: string;
    email: string;
    adminRole: string;
    permissions: unknown;
  }
) {
  if (!isSuperAdminRole(actor.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Forbidden: Only Super Admin can create new administrator accounts.',
    };
  }

  const name = (input.name || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const adminRole = (input.adminRole || 'ADMIN').trim().toUpperCase();

  if (name.length < 2) {
    return { ok: false as const, status: 400, error: 'Admin name must be at least 2 characters.' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, status: 400, error: 'Please provide a valid administrator email.' };
  }
  if (!isAssignableAdminRole(adminRole)) {
    return {
      ok: false as const,
      status: 400,
      error: 'Invalid or restricted admin role selected. Super Admin cannot be assigned.',
    };
  }

  const sanitizedPermissions = sanitizeAssignablePermissions(input.permissions);
  if (sanitizedPermissions.length === 0) {
    return {
      ok: false as const,
      status: 400,
      error: 'Assign at least one administrative module permission.',
    };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return {
      ok: false as const,
      status: 409,
      error: 'An account with this email already exists in the system.',
    };
  }

  const { rawToken, tokenHash } = generateOneTimeResetToken();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

  const created = await prisma.user.create({
    data: {
      name,
      email,
      role: UserRole.ADMIN,
      isVerified: true,
      isActive: true,
      adminRole,
      adminPermissionsJson: JSON.stringify(sanitizedPermissions),
      createdByAdminId: actor.id,
      passwordHash: createLockedPendingHash(),
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: expiresAt,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.id,
      action: 'ADMIN_ACCOUNT_CREATED',
      entityType: 'AdminUser',
      entityId: created.id,
      detailsJson: JSON.stringify({
        createdBy: actor.email,
        targetEmail: created.email,
        adminRole,
        permissions: sanitizedPermissions,
      }),
    },
  });

  await sendNotification({
    userId: created.id,
    title: 'Administrator Account Invitation',
    message: `Super Admin ${actor.name} provisioned your ${adminRole} account. Complete your one-time password setup to sign in.`,
    link: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
  });

  revalidatePath('/dashboard/admin');

  return {
    ok: true as const,
    status: 201,
    admin: serializeSafeAdminAccount(created),
    inviteToken: rawToken,
    setupPath: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
  };
}

export async function updateManagedAdminPermissions(
  actor: AuthSessionUser,
  input: {
    targetUserId: string;
    adminRole: string;
    permissions: unknown;
  }
) {
  if (!isSuperAdminRole(actor.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Forbidden: Only Super Admin can modify administrator roles and permissions.',
    };
  }

  const target = await prisma.user.findUnique({ where: { id: input.targetUserId } });
  if (!target || target.role !== UserRole.ADMIN) {
    return { ok: false as const, status: 404, error: 'Target administrator account not found.' };
  }

  if (isSuperAdminRole(target.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Root Super Admin permissions cannot be downgraded or altered through staff management.',
    };
  }

  const adminRole = (input.adminRole || '').trim().toUpperCase();
  if (!isAssignableAdminRole(adminRole)) {
    return {
      ok: false as const,
      status: 400,
      error: 'Invalid or restricted admin role selected.',
    };
  }

  const sanitizedPermissions = sanitizeAssignablePermissions(input.permissions);
  if (sanitizedPermissions.length === 0) {
    return {
      ok: false as const,
      status: 400,
      error: 'Select at least one module permission for the administrator.',
    };
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      adminRole,
      adminPermissionsJson: JSON.stringify(sanitizedPermissions),
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.id,
      action: 'ADMIN_PERMISSIONS_UPDATED',
      entityType: 'AdminUser',
      entityId: target.id,
      detailsJson: JSON.stringify({
        updatedBy: actor.email,
        targetEmail: target.email,
        adminRole,
        permissions: sanitizedPermissions,
      }),
    },
  });

  revalidatePath('/dashboard/admin');

  return {
    ok: true as const,
    status: 200,
    admin: serializeSafeAdminAccount(updated),
  };
}

export async function setManagedAdminActiveStatus(
  actor: AuthSessionUser,
  input: {
    targetUserId: string;
    isActive: boolean;
  }
) {
  if (!isSuperAdminRole(actor.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Forbidden: Only Super Admin can activate or deactivate administrator accounts.',
    };
  }

  const target = await prisma.user.findUnique({ where: { id: input.targetUserId } });
  if (!target || target.role !== UserRole.ADMIN) {
    return { ok: false as const, status: 404, error: 'Target administrator account not found.' };
  }

  if (target.id === actor.id || isSuperAdminRole(target.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Cannot deactivate your own account or a Super Admin account.',
    };
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { isActive: Boolean(input.isActive) },
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.id,
      action: updated.isActive ? 'ADMIN_ACCOUNT_ACTIVATED' : 'ADMIN_ACCOUNT_DEACTIVATED',
      entityType: 'AdminUser',
      entityId: target.id,
      detailsJson: JSON.stringify({
        actorEmail: actor.email,
        targetEmail: target.email,
        isActive: updated.isActive,
      }),
    },
  });

  revalidatePath('/dashboard/admin');

  return {
    ok: true as const,
    status: 200,
    admin: serializeSafeAdminAccount(updated),
  };
}

export async function initiateManagedAdminPasswordReset(
  actor: AuthSessionUser,
  input: { targetUserId: string }
) {
  if (!isSuperAdminRole(actor.adminRole)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Forbidden: Only Super Admin can initiate administrator password recovery.',
    };
  }

  const target = await prisma.user.findUnique({ where: { id: input.targetUserId } });
  if (!target || target.role !== UserRole.ADMIN) {
    return { ok: false as const, status: 404, error: 'Target administrator account not found.' };
  }
  if (!target.isActive) {
    return {
      ok: false as const,
      status: 400,
      error: 'Activate the administrator account before initiating password recovery.',
    };
  }

  const { rawToken, tokenHash } = generateOneTimeResetToken();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: expiresAt,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.id,
      action: 'ADMIN_PASSWORD_RESET_INITIATED',
      entityType: 'AdminUser',
      entityId: target.id,
      detailsJson: JSON.stringify({
        initiatedBy: actor.email,
        targetEmail: target.email,
        expiresAt: expiresAt.toISOString(),
      }),
    },
  });

  await sendNotification({
    userId: target.id,
    title: 'Administrator Password Recovery Link',
    message: `Super Admin ${actor.name} generated a one-time password recovery token for your account.`,
    link: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
  });

  revalidatePath('/dashboard/admin');

  return {
    ok: true as const,
    status: 200,
    admin: serializeSafeAdminAccount(updated),
    resetToken: rawToken,
    setupPath: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
  };
}
