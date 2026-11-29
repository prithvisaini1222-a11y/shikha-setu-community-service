'use server';

import { prisma } from '@/lib/db/prisma';
import {
  authorizeAdminAction,
  authorizeSuperAdminAction,
} from '@/lib/admin/admin-api-auth';
import {
  createManagedAdminAccount,
  initiateManagedAdminPasswordReset,
  setManagedAdminActiveStatus,
  updateManagedAdminPermissions,
} from '@/lib/admin/admin-accounts-service';
import { sendNotification } from '@/lib/notifications/service';
import {
  createLockedPendingHash,
  generateOneTimeResetToken,
} from '@/lib/auth/password';
import { UserRole, VerificationStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function verifyInstitutionAction(institutionId: string, status: VerificationStatus) {
  const auth = await authorizeAdminAction('verification');
  if ('error' in auth) return { error: auth.error };
  const user = auth.user;

  const institution = await prisma.institution.update({
    where: { id: institutionId },
    data: { verificationStatus: status },
    include: { user: true },
  });

  if (status === VerificationStatus.VERIFIED) {
    await prisma.user.update({
      where: { id: institution.userId },
      data: { isVerified: true },
    });
  }

  await sendNotification({
    userId: institution.userId,
    title: `Institution Verification Update: ${status}`,
    message: `Your Child Care Institution verification status is now: ${status}.`,
    link: '/dashboard/institution',
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `INSTITUTION_${status}`,
      entityType: 'Institution',
      entityId: institutionId,
      detailsJson: JSON.stringify({ adminName: user.name, status }),
    },
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

export async function verifyVolunteerAction(volunteerId: string, status: VerificationStatus) {
  const auth = await authorizeAdminAction('verification');
  if ('error' in auth) return { error: auth.error };
  const user = auth.user;

  const volunteer = await prisma.volunteer.update({
    where: { id: volunteerId },
    data: { verificationStatus: status },
    include: { user: true },
  });

  if (status === VerificationStatus.VERIFIED) {
    await prisma.user.update({
      where: { id: volunteer.userId },
      data: { isVerified: true },
    });
  }

  await sendNotification({
    userId: volunteer.userId,
    title: `Volunteer Verification: ${status}`,
    message: `Your educator verification has been set to ${status}.`,
    link: '/dashboard/volunteer',
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `VOLUNTEER_${status}`,
      entityType: 'Volunteer',
      entityId: volunteerId,
      detailsJson: JSON.stringify({ adminName: user.name, status }),
    },
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

export async function toggleUserVerificationAction(userId: string, isVerified: boolean) {
  const auth = await authorizeAdminAction('users');
  if ('error' in auth) return { error: auth.error };

  await prisma.user.update({
    where: { id: userId },
    data: { isVerified },
  });

  await prisma.auditLog.create({
    data: {
      userId: auth.user.id,
      action: isVerified ? 'USER_VERIFIED' : 'USER_UNVERIFIED',
      entityType: 'User',
      entityId: userId,
      detailsJson: JSON.stringify({ adminName: auth.user.name, isVerified }),
    },
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

export async function requestChangesAction({
  entityType,
  entityId,
  notes,
}: {
  entityType: 'Institution' | 'Volunteer';
  entityId: string;
  notes: string;
}) {
  const auth = await authorizeAdminAction('verification');
  if ('error' in auth) return { error: auth.error };
  const user = auth.user;

  let targetUserId = '';
  if (entityType === 'Institution') {
    const inst = await prisma.institution.findUnique({ where: { id: entityId } });
    if (inst) targetUserId = inst.userId;
  } else {
    const vol = await prisma.volunteer.findUnique({ where: { id: entityId } });
    if (vol) targetUserId = vol.userId;
  }

  if (targetUserId) {
    await sendNotification({
      userId: targetUserId,
      title: 'Verification Changes Requested',
      message: `Admin review note: "${notes}". Please update your verification documentation.`,
      link: entityType === 'Institution' ? '/dashboard/institution' : '/dashboard/volunteer',
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `${entityType.toUpperCase()}_CHANGES_REQUESTED`,
      entityType,
      entityId,
      detailsJson: JSON.stringify({ adminName: user.name, notes }),
    },
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

export async function updateNeedStatusByAdminAction(needId: string, status: any) {
  const auth = await authorizeAdminAction('needs');
  if ('error' in auth) return { error: auth.error };
  const user = auth.user;

  await prisma.institutionNeed.update({
    where: { id: needId },
    data: { status },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `NEED_STATUS_${status}`,
      entityType: 'InstitutionNeed',
      entityId: needId,
      detailsJson: JSON.stringify({ adminName: user.name, status }),
    },
  });

  revalidatePath('/dashboard/admin');
  revalidatePath('/needs');
  return { success: true };
}

export async function updateSessionStatusByAdminAction({
  sessionId,
  status,
  attendanceCount,
}: {
  sessionId: string;
  status: any;
  attendanceCount?: number;
}) {
  const auth = await authorizeAdminAction('sessions');
  if ('error' in auth) return { error: auth.error };

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      status,
      attendanceCount: attendanceCount ?? undefined,
    },
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

export async function updateDonationStatusByAdminAction(donationId: string, status: any) {
  const auth = await authorizeAdminAction('donations');
  if ('error' in auth) return { error: auth.error };

  const updates: any = { status };
  if (status === 'INSTITUTION_RECEIVED') {
    updates.receivedAt = new Date();
  } else if (status === 'INSTITUTION_VERIFIED' || status === 'FULFILLED') {
    updates.verifiedAt = new Date();
  }

  await prisma.donation.update({
    where: { id: donationId },
    data: updates,
  });

  revalidatePath('/dashboard/admin');
  return { success: true };
}

// ==========================================
// SUPER ADMIN: ADMINISTRATOR LIFECYCLE ACTIONS
// ==========================================

export async function createAdminAccountAction(input: {
  name: string;
  email: string;
  adminRole: string;
  permissions: string[];
}) {
  const auth = await authorizeSuperAdminAction();
  if ('error' in auth) return { error: auth.error };

  const res = await createManagedAdminAccount(auth.user, input);
  if (!res.ok) return { error: res.error };

  return {
    success: true,
    admin: res.admin,
    inviteToken: res.inviteToken,
    setupPath: res.setupPath,
  };
}

export async function updateAdminPermissionsAction(input: {
  targetUserId: string;
  adminRole: string;
  permissions: string[];
}) {
  const auth = await authorizeSuperAdminAction();
  if ('error' in auth) return { error: auth.error };

  const res = await updateManagedAdminPermissions(auth.user, input);
  if (!res.ok) return { error: res.error };

  return { success: true, admin: res.admin };
}

export async function toggleAdminActiveAction(input: {
  targetUserId: string;
  isActive: boolean;
}) {
  const auth = await authorizeSuperAdminAction();
  if ('error' in auth) return { error: auth.error };

  const res = await setManagedAdminActiveStatus(auth.user, input);
  if (!res.ok) return { error: res.error };

  return { success: true, admin: res.admin };
}

export async function initiateAdminPasswordResetAction(targetUserId: string) {
  const auth = await authorizeSuperAdminAction();
  if ('error' in auth) return { error: auth.error };

  const res = await initiateManagedAdminPasswordReset(auth.user, { targetUserId });
  if (!res.ok) return { error: res.error };

  return {
    success: true,
    admin: res.admin,
    resetToken: res.resetToken,
    setupPath: res.setupPath,
  };
}

function sanitizeDocUrl(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

/**
 * Provisions an Institution / CCI account strictly through Admin governance
 * (never available on public self-registration) and issues a one-time setup link.
 */
export async function provisionManagedInstitutionAction(input: {
  orgName: string;
  email: string;
  registrationNumber: string;
  state: string;
  city: string;
  address: string;
  contactPerson: string;
  phone: string;
  childCount?: number;
  verificationDocUrl?: string;
  autoVerify?: boolean;
}) {
  const auth = await authorizeAdminAction('institutions');
  if ('error' in auth) return { error: auth.error };
  const actor = auth.user;

  const orgName = (input.orgName || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const registrationNumber = (input.registrationNumber || '').trim();
  const state = (input.state || '').trim();
  const city = (input.city || '').trim();
  const address = (input.address || '').trim();
  const contactPerson = (input.contactPerson || '').trim();
  const phone = (input.phone || '').trim();
  const childCount = Math.max(0, Math.min(5000, Number(input.childCount ?? 0) || 0));
  const safeDocUrl = sanitizeDocUrl(input.verificationDocUrl);

  if (orgName.length < 3) return { error: 'Organization name must be at least 3 characters.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid institutional email address.' };
  }
  if (!registrationNumber || !state || !city || !contactPerson || !phone) {
    return { error: 'Registration number, state, city, contact person, and phone are required.' };
  }
  if (input.verificationDocUrl && input.verificationDocUrl.trim() && !safeDocUrl) {
    return { error: 'Verification document URL must start with https://, http://, or /.' };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: 'An account with this email already exists.' };
  }

  const { rawToken, tokenHash } = generateOneTimeResetToken();
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
  const autoVerify = Boolean(input.autoVerify);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: orgName,
        email,
        role: UserRole.INSTITUTION,
        isVerified: autoVerify,
        isActive: true,
        createdByAdminId: actor.id,
        passwordHash: createLockedPendingHash(),
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: expiresAt,
      },
    });

    const institution = await tx.institution.create({
      data: {
        userId: user.id,
        orgName,
        registrationNumber,
        state,
        city,
        address: address || `${city}, ${state}`,
        contactPerson,
        phone,
        email,
        childCount,
        verificationStatus: autoVerify ? VerificationStatus.VERIFIED : VerificationStatus.PENDING,
        verificationDocUrl: safeDocUrl,
      },
      include: { user: true },
    });

    return institution;
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.id,
      action: 'INSTITUTION_MANAGED_CREATED',
      entityType: 'Institution',
      entityId: created.id,
      detailsJson: JSON.stringify({
        adminEmail: actor.email,
        orgName: created.orgName,
        email,
        autoVerify,
      }),
    },
  });

  revalidatePath('/dashboard/admin');

  return {
    success: true,
    institution: created,
    inviteToken: rawToken,
    setupPath: `/auth/reset-password?token=${encodeURIComponent(rawToken)}`,
  };
}
