import { NextRequest, NextResponse } from 'next/server';
import { completeUserPasswordReset } from '@/lib/auth/admin-auth-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === 'string' ? body.token : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const confirmPassword = typeof body?.confirmPassword === 'string' ? body.confirmPassword : '';

    const result = await completeUserPasswordReset({
      token,
      password,
      confirmPassword,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      isAdmin: result.isAdmin,
      email: result.email,
    });
  } catch (err) {
    console.error('Reset password route error:', err);
    return NextResponse.json(
      { error: 'Unable to complete password setup.' },
      { status: 500 }
    );
  }
}
