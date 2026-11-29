import { UserRole } from '@prisma/client';

export const SUPER_ADMIN_ROLE = 'SUPER_ADMIN' as const;

export const ADMIN_MODULES = [
  { id: 'overview', label: 'Overview', description: 'Platform metrics and summary KPIs' },
  { id: 'users', label: 'Users', description: 'View and verify platform user accounts' },
  { id: 'learners', label: 'Learners', description: 'View child-safe learner roster' },
  { id: 'volunteers', label: 'Volunteers', description: 'Manage volunteer educators' },
  { id: 'donors', label: 'Donors', description: 'View donor accounts and activity' },
  { id: 'institutions', label: 'Institutions', description: 'Manage partner child care institutions' },
  { id: 'verification', label: 'Verification', description: 'Approve or reject institution & volunteer KYC' },
  { id: 'curriculum', label: 'Learning Content', description: 'Manage NCERT chapters, videos & trusted channels' },
  { id: 'needs', label: 'Needs', description: 'Review and update institutional needs' },
  { id: 'donations', label: 'Donations', description: 'Track and verify supply fulfillment' },
  { id: 'sessions', label: 'Teaching Sessions', description: 'Monitor and update scheduled sessions' },
  { id: 'reports', label: 'Reports', description: 'Review POCSO and content safety reports' },
  { id: 'impact', label: 'Impact', description: 'View platform ecosystem analytics' },
  { id: 'notifications', label: 'Notifications', description: 'Governance alerts and verification signals' },
  { id: 'settings', label: 'Settings & Audit Logs', description: 'Inspect immutable governance audit logs' },
  { id: 'admin_team', label: 'Admin Management', description: 'Create/manage admin accounts and permissions (Super Admin only)' },
] as const;

export type AdminModuleId = (typeof ADMIN_MODULES)[number]['id'];

export const ALL_ADMIN_MODULE_IDS: AdminModuleId[] = ADMIN_MODULES.map((m) => m.id);

export const ASSIGNABLE_ADMIN_MODULE_IDS: AdminModuleId[] = ALL_ADMIN_MODULE_IDS.filter(
  (id) => id !== 'admin_team'
);

export const ASSIGNABLE_ADMIN_ROLES = [
  {
    id: 'ADMIN',
    label: 'General Admin',
    description: 'Scoped operational administration across assigned modules.',
  },
  {
    id: 'VERIFICATION_ADMIN',
    label: 'Verification & KYC Admin',
    description: 'Focused on Institution, Volunteer & Donor KYC review.',
  },
  {
    id: 'CONTENT_ADMIN',
    label: 'Curriculum & Content Admin',
    description: 'Focused on NCERT chapters, learning videos & trusted channels.',
  },
  {
    id: 'COMPLIANCE_ADMIN',
    label: 'Safety & Compliance Admin',
    description: 'Focused on POCSO compliance, safety reports & audit monitoring.',
  },
  {
    id: 'OPERATIONS_ADMIN',
    label: 'Operations Admin',
    description: 'Focused on institutional needs, donations & teaching sessions.',
  },
] as const;

export type AssignableAdminRole = (typeof ASSIGNABLE_ADMIN_ROLES)[number]['id'];

export function isAssignableAdminRole(role?: string | null): role is AssignableAdminRole {
  return ASSIGNABLE_ADMIN_ROLES.some((r) => r.id === role);
}

export function isSuperAdminRole(adminRole?: string | null): boolean {
  return adminRole === SUPER_ADMIN_ROLE;
}

export function sanitizeAssignablePermissions(permissions: unknown): AdminModuleId[] {
  if (!Array.isArray(permissions)) return [];
  const validSet = new Set<string>(ASSIGNABLE_ADMIN_MODULE_IDS);
  const deduped = new Set<AdminModuleId>();
  for (const item of permissions) {
    if (typeof item === 'string' && validSet.has(item)) {
      deduped.add(item as AdminModuleId);
    }
  }
  return Array.from(deduped);
}

export function parseAdminPermissions(
  permissionsJson?: string | null,
  adminRole?: string | null
): AdminModuleId[] {
  if (isSuperAdminRole(adminRole)) {
    return [...ALL_ADMIN_MODULE_IDS];
  }
  if (!permissionsJson) return [];
  try {
    const parsed = JSON.parse(permissionsJson);
    return sanitizeAssignablePermissions(parsed);
  } catch {
    return [];
  }
}

export function hasAdminModulePermission(
  user: {
    role?: UserRole | string | null;
    isActive?: boolean | null;
    adminRole?: string | null;
    adminPermissions?: AdminModuleId[];
    adminPermissionsJson?: string | null;
  } | null,
  moduleId: AdminModuleId
): boolean {
  if (!user || user.role !== UserRole.ADMIN || user.isActive === false) {
    return false;
  }
  if (isSuperAdminRole(user.adminRole)) {
    return true;
  }
  if (moduleId === 'admin_team') {
    return false;
  }
  const perms =
    user.adminPermissions ?? parseAdminPermissions(user.adminPermissionsJson, user.adminRole);
  return perms.includes(moduleId);
}
