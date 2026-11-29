import { NextRequest, NextResponse } from 'next/server';
import { requestUserPasswordReset } from '@/lib/auth/admin-auth-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email : '';
    const res = await requestUserPasswordReset(email);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ success: true, message: res.message });
  } catch (err) {
    console.error('Forgot password route error:', err);
    return NextResponse.json(
      { error: 'Unable to process account recovery request.' },
      { status: 500 }
    );
  }
}
