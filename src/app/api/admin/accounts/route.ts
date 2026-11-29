import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdminApi } from '@/lib/admin/admin-api-auth';
import {
  createManagedAdminAccount,
  initiateManagedAdminPasswordReset,
  listManagedAdminAccounts,
  setManagedAdminActiveStatus,
  updateManagedAdminPermissions,
} from '@/lib/admin/admin-accounts-service';

export async function GET() {
  const guard = await requireSuperAdminApi();
  if (!guard.ok) return guard.response;

  const res = await listManagedAdminAccounts(guard.user);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json({ admins: res.admins });
}

export async function POST(request: NextRequest) {
  const guard = await requireSuperAdminApi();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => ({}));
  const res = await createManagedAdminAccount(guard.user, {
    name: typeof body?.name === 'string' ? body.name : '',
    email: typeof body?.email === 'string' ? body.email : '',
    adminRole: typeof body?.adminRole === 'string' ? body.adminRole : 'ADMIN',
    permissions: body?.permissions,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json(
    {
      success: true,
      admin: res.admin,
      inviteToken: res.inviteToken,
      setupPath: res.setupPath,
    },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const guard = await requireSuperAdminApi();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => ({}));
  const action = typeof body?.action === 'string' ? body.action : '';
  const targetUserId = typeof body?.targetUserId === 'string' ? body.targetUserId : '';

  if (!targetUserId) {
    return NextResponse.json({ error: 'targetUserId is required.' }, { status: 400 });
  }

  if (action === 'update_permissions') {
    const res = await updateManagedAdminPermissions(guard.user, {
      targetUserId,
      adminRole: typeof body?.adminRole === 'string' ? body.adminRole : 'ADMIN',
      permissions: body?.permissions,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ success: true, admin: res.admin });
  }

  if (action === 'toggle_active') {
    const res = await setManagedAdminActiveStatus(guard.user, {
      targetUserId,
      isActive: Boolean(body?.isActive),
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ success: true, admin: res.admin });
  }

  if (action === 'initiate_password_reset') {
    const res = await initiateManagedAdminPasswordReset(guard.user, { targetUserId });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({
      success: true,
      admin: res.admin,
      resetToken: res.resetToken,
      setupPath: res.setupPath,
    });
  }

  return NextResponse.json({ error: 'Unsupported admin account action.' }, { status: 400 });
}
