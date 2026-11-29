import { NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { AuthSessionUser, getCurrentUser } from '@/lib/auth/session';
import {
  AdminModuleId,
  hasAdminModulePermission,
  isSuperAdminRole,
} from './permissions';

export type AdminGuardSuccess = { ok: true; user: AuthSessionUser };
export type AdminGuardFailure = { ok: false; response: NextResponse; error: string; status: number };

/**
 * Verifies an active authenticated Admin user for API routes.
 */
export async function requireAdminApi(
  requiredModule?: AdminModuleId
): Promise<AdminGuardSuccess | AdminGuardFailure> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required.',
      response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }

  if (user.role !== UserRole.ADMIN || !user.isActive || !user.adminRole) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Active administrator privileges required.',
      response: NextResponse.json(
        { error: 'Forbidden: Active administrator privileges required.' },
        { status: 403 }
      ),
    };
  }

  if (requiredModule && !hasAdminModulePermission(user, requiredModule)) {
    return {
      ok: false,
      status: 403,
      error: `Forbidden: Missing '${requiredModule}' module permission.`,
      response: NextResponse.json(
        { error: `Forbidden: Missing '${requiredModule}' module permission.` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user };
}

/**
 * Verifies an active authenticated Super Admin for API routes.
 */
export async function requireSuperAdminApi(): Promise<AdminGuardSuccess | AdminGuardFailure> {
  const base = await requireAdminApi();
  if (!base.ok) return base;

  if (!isSuperAdminRole(base.user.adminRole)) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Super Admin privileges required.',
      response: NextResponse.json(
        { error: 'Forbidden: Super Admin privileges required.' },
        { status: 403 }
      ),
    };
  }

  return base;
}

/**
 * Helper for Server Actions requiring a specific Admin module permission.
 */
export async function authorizeAdminAction(
  requiredModule?: AdminModuleId
): Promise<{ user: AuthSessionUser } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'Unauthorized: Please sign in first.' };
  }
  if (user.role !== UserRole.ADMIN || !user.isActive || !user.adminRole) {
    return { error: 'Unauthorized: Active administrator account required.' };
  }
  if (requiredModule && !hasAdminModulePermission(user, requiredModule)) {
    return { error: `Forbidden: You do not have permission for '${requiredModule}'.` };
  }
  return { user };
}

/**
 * Helper for Server Actions restricted strictly to Super Admin.
 */
export async function authorizeSuperAdminAction(): Promise<
  { user: AuthSessionUser } | { error: string }
> {
  const auth = await authorizeAdminAction();
  if ('error' in auth) return auth;
  if (!isSuperAdminRole(auth.user.adminRole)) {
    return { error: 'Forbidden: Only Super Admin can manage administrator accounts.' };
  }
  return auth;
}
