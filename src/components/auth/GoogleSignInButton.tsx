'use client';

import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  createGoogleAuthProvider,
  getFirebaseAuth,
  getFriendlyFirebaseAuthError,
  isFirebaseClientConfigured,
} from '@/lib/firebase/client';

export interface GoogleAuthSuccessPayload {
  idToken: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

interface GoogleSignInButtonProps {
  label?: string;
  disabled?: boolean;
  onSuccess: (payload: GoogleAuthSuccessPayload) => Promise<void> | void;
  onError: (message: string) => void;
}

export function GoogleSignInButton({
  label = 'Continue with Google',
  disabled = false,
  onSuccess,
  onError,
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);

  if (!isFirebaseClientConfigured()) {
    return null;
  }

  const handleClick = async () => {
    if (loading || disabled) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      onError('Firebase authentication is not initialized.');
      return;
    }

    setLoading(true);
    try {
      const provider = createGoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      const idToken = await credential.user.getIdToken();
      await onSuccess({
        idToken,
        email: credential.user.email || '',
        name: credential.user.displayName || credential.user.email?.split('@')[0] || 'User',
        emailVerified: Boolean(credential.user.emailVerified),
      });
    } catch (err) {
      onError(getFriendlyFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      data-testid="google-signin-button"
      disabled={disabled || loading}
      onClick={handleClick}
      className="w-full h-10.5 rounded-xl border border-[#E2E8E0] bg-white hover:bg-[#FAFBF9] hover:border-[#78B98A] text-[#18261E] text-xs sm:text-sm font-semibold shadow-2xs transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.05 21.19 7.21 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5 14c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.28H1.01C.37 7.56 0 9.01 0 11.71s.37 4.15 1.01 5.43L5 14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.86c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.81 1.01 6.86L5 10c.99-2.95 3.75-5.14 7-5.14Z"
        />
      </svg>
      <span>{loading ? 'Connecting Google...' : label}</span>
    </button>
  );
}
