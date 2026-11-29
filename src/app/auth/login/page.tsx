import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { resolvePostAuthDestination } from '@/lib/auth/rbac';
import { LoginFormClient } from '@/components/auth/LoginFormClient';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string;
    redirect?: string;
    returnUrl?: string;
    mode?: string;
    accessDenied?: string;
  }>;
}) {
  const sp = (await searchParams) || {};
  const redirectUrl = sp.redirect || sp.returnUrl || '';

  const currentUser = await getCurrentUser();
  if (currentUser) {
    const { destination } = resolvePostAuthDestination(currentUser.role, redirectUrl);
    redirect(destination);
  }

  return (
    <LoginFormClient
      redirectUrl={redirectUrl}
      intendedRole={sp.role || ''}
      initialMode={sp.mode === 'admin' ? 'admin' : 'standard'}
      accessDenied={sp.accessDenied === '1'}
    />
  );
}
