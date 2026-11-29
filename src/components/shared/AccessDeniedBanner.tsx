'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { ShieldAlert, X } from 'lucide-react';

function AccessDeniedBannerInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);

  const isDenied = searchParams.get('accessDenied') === '1';
  const fromSection = searchParams.get('from');
  const reason = searchParams.get('reason');

  if (!isDenied || dismissed) return null;

  const handleClose = () => {
    setDismissed(true);
    const next = new URLSearchParams(searchParams.toString());
    next.delete('accessDenied');
    next.delete('from');
    next.delete('reason');
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  };

  return (
    <div className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B] px-4 py-2.5 text-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-medium">
          <ShieldAlert className="w-4 h-4 shrink-0 text-[#DC2626]" />
          <span>
            {reason === 'role_mismatch'
              ? 'The requested section requires a different account role. You have been directed to your authorised workspace.'
              : fromSection
              ? `Access restricted: "${fromSection}" requires a different account role. You have been returned to your workspace.`
              : 'Access restricted: you do not have permission to open that portal section.'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Dismiss access notice"
          className="p-1 rounded hover:bg-red-100 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AccessDeniedBanner() {
  return (
    <Suspense fallback={null}>
      <AccessDeniedBannerInner />
    </Suspense>
  );
}
