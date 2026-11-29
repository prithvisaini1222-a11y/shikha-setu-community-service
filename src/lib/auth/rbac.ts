import { UserRole } from '@prisma/client';

/**
 * Only these three roles may self-register through public Join ShikshaSetu flows.
 * INSTITUTION (managed onboarding) and ADMIN (system administrator) are strictly excluded.
 */
export const PUBLIC_SELF_REGISTRATION_ROLES = [
  UserRole.LEARNER,
  UserRole.VOLUNTEER,
  UserRole.DONOR,
] as const;

export type PublicRegistrationRole = (typeof PUBLIC_SELF_REGISTRATION_ROLES)[number];

export const ROLE_DISPLAY_LABELS: Record<UserRole, string> = {
  LEARNER: 'Student / Learner',
  VOLUNTEER: 'Volunteer / Teacher',
  DONOR: 'Donor / Sponsor',
  INSTITUTION: 'Institution (Managed)',
  ADMIN: 'Administrator',
};

/**
 * Canonical authorized home workspace per role.
 * Structured cleanly so future Firebase Auth custom claims can map 1:1.
 */
export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case UserRole.LEARNER:
      return '/dashboard/learner';
    case UserRole.VOLUNTEER:
      return '/dashboard/volunteer';
    case UserRole.DONOR:
      return '/dashboard/donor';
    case UserRole.INSTITUTION:
      return '/dashboard/institution';
    case UserRole.ADMIN:
      return '/dashboard/admin';
    default:
      return '/';
  }
}

/**
 * Validates that a post-auth redirect target is a safe internal relative path.
 * Blocks open-redirect schemes (http:, https:, //, javascript:, CRLF) and auth loops.
 */
export function sanitizeInternalRedirect(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
  if (/[\r\n]/.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('/auth/login') ||
    lower.startsWith('/auth/register') ||
    lower.startsWith('/login')
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Checks whether an authenticated role is permitted to visit a target internal path.
 */
export function isPathAllowedForRole(pathnameWithQuery: string, role: UserRole): boolean {
  const pathname = pathnameWithQuery.split('?')[0].split('#')[0].toLowerCase();

  if (role === UserRole.ADMIN) {
    return true;
  }

  // Admin & Institution private dashboards are off-limits to non-authorized roles
  if (pathname.startsWith('/dashboard/admin') || pathname.startsWith('/admin')) {
    return false;
  }
  if (pathname.startsWith('/dashboard/institution')) {
    return role === UserRole.INSTITUTION;
  }

  // Student / Learner routes
  if (pathname.startsWith('/dashboard/learner') || pathname.startsWith('/learner') || pathname.startsWith('/learn')) {
    return role === UserRole.LEARNER;
  }

  // Volunteer routes
  if (
    pathname.startsWith('/dashboard/volunteer') ||
    pathname.startsWith('/teach/sessions')
  ) {
    return role === UserRole.VOLUNTEER || role === UserRole.INSTITUTION;
  }
  if (pathname === '/teach' || pathname.startsWith('/volunteer')) {
    return role === UserRole.VOLUNTEER;
  }

  // Donor routes
  if (pathname.startsWith('/dashboard/donor') || pathname.startsWith('/donate')) {
    return role === UserRole.DONOR;
  }

  // Shared informational or cross-role public pages
  return true;
}

/**
 * Resolves post-login or post-registration destination strictly against the user's
 * verified database role and validates any requested internal redirect URL.
 */
export function resolvePostAuthDestination(
  role: UserRole,
  requestedRedirect?: string | null
): { destination: string; roleMismatch: boolean } {
  const safePath = sanitizeInternalRedirect(requestedRedirect);
  const roleHome = getRoleDashboardPath(role);

  if (!safePath) {
    return {
      destination: role === UserRole.LEARNER ? '/dashboard/learner?welcome=true' : roleHome,
      roleMismatch: false,
    };
  }

  if (isPathAllowedForRole(safePath, role)) {
    return { destination: safePath, roleMismatch: false };
  }

  const separator = roleHome.includes('?') ? '&' : '?';
  return {
    destination: `${roleHome}${separator}accessDenied=1&reason=role_mismatch`,
    roleMismatch: true,
  };
}
