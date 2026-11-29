import { cookies } from 'next/headers';
import { prisma } from '@/lib/db/prisma';
import { UserRole } from '@prisma/client';
import { redirect } from 'next/navigation';
import { getRoleDashboardPath } from './rbac';
import {
  AdminModuleId,
  parseAdminPermissions,
  isSuperAdminRole,
} from '@/lib/admin/permissions';
import { signSessionToken, verifySessionToken } from './session-token';

export const SESSION_COOKIE_NAME = 'shikshasetu_session_uid';

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string | null;
  isVerified: boolean;
  isActive: boolean;
  adminRole: string | null;
  adminPermissions: AdminModuleId[];
  institutionId?: string;
  volunteerId?: string;
  learnerId?: string;
  classLevel?: number;
}

export async function getCurrentUser(): Promise<AuthSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const sessionUserId = verifySessionToken(rawCookie);

    if (!sessionUserId) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: sessionUserId },
      include: {
        institution: { select: { id: true } },
        volunteer: { select: { id: true } },
        learner: { select: { id: true, classLevel: true } },
      },
    });

    if (!user || !user.isActive) {
      return null;
    }

    const adminPermissions =
      user.role === UserRole.ADMIN
        ? parseAdminPermissions(user.adminPermissionsJson, user.adminRole)
        : [];

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      isVerified: user.isVerified,
      isActive: user.isActive,
      adminRole: user.adminRole ?? null,
      adminPermissions,
      institutionId: user.institution?.id,
      volunteerId: user.volunteer?.id,
      learnerId: user.learner?.id,
      classLevel: user.learner?.classLevel || 6,
    };
  } catch (err) {
    console.error('Error fetching current session user:', err);
    return null;
  }
}

export async function requireAuth(redirectBackPath?: string): Promise<AuthSessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    if (redirectBackPath && redirectBackPath.startsWith('/')) {
      redirect(`/auth/login?redirect=${encodeURIComponent(redirectBackPath)}`);
    }
    redirect('/auth/login');
  }
  return user;
}

export async function requireRole(
  allowedRoles: UserRole | UserRole[],
  sectionLabel?: string
): Promise<AuthSessionUser> {
  const user = await requireAuth();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!roles.includes(user.role)) {
    const targetHome = getRoleDashboardPath(user.role);
    const params = new URLSearchParams({ accessDenied: '1' });
    if (sectionLabel) params.set('from', sectionLabel);
    redirect(`${targetHome}?${params.toString()}`);
  }
  if (
    user.role === UserRole.ADMIN &&
    (!user.adminRole || (!isSuperAdminRole(user.adminRole) && user.adminPermissions.length === 0))
  ) {
    redirect('/auth/login?accessDenied=1');
  }
  return user;
}

export async function requireAdmin(): Promise<AuthSessionUser> {
  return requireRole(UserRole.ADMIN, 'Admin Console');
}

export async function setSessionUser(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionUser() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
