import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminUser } from '@/lib/auth/admin-auth-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const redirectUrl = typeof body?.redirectUrl === 'string' ? body.redirectUrl : '';

    const result = await authenticateAdminUser({ email, password, redirectUrl });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      role: result.role,
      adminRole: result.adminRole,
      permissions: result.permissions,
      redirectTo: result.redirectTo,
    });
  } catch (err) {
    console.error('Admin login route error:', err);
    return NextResponse.json(
      { error: 'Unable to process administrator authentication.' },
      { status: 500 }
    );
  }
}
