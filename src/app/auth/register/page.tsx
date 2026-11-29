import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { resolvePostAuthDestination } from '@/lib/auth/rbac';
import { RegisterFormClient } from '@/components/auth/RegisterFormClient';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; redirect?: string; returnUrl?: string }>;
}) {
  const sp = (await searchParams) || {};
  const redirectUrl = sp.redirect || sp.returnUrl || '';

  const currentUser = await getCurrentUser();
  if (currentUser) {
    const { destination } = resolvePostAuthDestination(currentUser.role, redirectUrl);
    redirect(destination);
  }

  return <RegisterFormClient initialRole={sp.role || ''} redirectUrl={redirectUrl} />;
}
