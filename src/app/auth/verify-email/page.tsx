'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendEmailVerification } from 'firebase/auth';
import { getFirebaseAuth, getFriendlyFirebaseAuthError } from '@/lib/firebase/client';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export default function VerifyEmailPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    const unsubscribe = auth.onAuthStateChanged((fbUser) => {
      if (fbUser) {
        setUserEmail(fbUser.email);
        setIsVerified(fbUser.emailVerified);
      } else {
        setUserEmail(null);
        setIsVerified(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    setError(null);
    setStatusMessage(null);
    const auth = getFirebaseAuth();
    const fbUser = auth?.currentUser;
    if (!fbUser) {
      setError('Please sign in first to resend your verification email.');
      return;
    }

    setBusy(true);
    try {
      await sendEmailVerification(fbUser);
      setStatusMessage(`Verification link sent to ${fbUser.email}. Check Inbox and Spam.`);
      setCooldown(60);
    } catch (err) {
      setError(getFriendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshStatus = async () => {
    setError(null);
    setStatusMessage(null);
    const auth = getFirebaseAuth();
    const fbUser = auth?.currentUser;
    if (!fbUser) {
      setError('No active Firebase session detected. Please sign in again.');
      return;
    }

    setBusy(true);
    try {
      await fbUser.reload();
      if (!fbUser.emailVerified) {
        setError('Email is not verified yet. Open the Gmail/email verification link first.');
        setIsVerified(false);
        return;
      }

      const idToken = await fbUser.getIdToken(true);
      const res = await fetch('/api/auth/verify-email-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const body = await res.json();
      if (!res.ok) {
        setError(body?.error || 'Could not sync email verification.');
        return;
      }

      setIsVerified(true);
      setStatusMessage('Email verified! Redirecting to your workspace...');
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 800);
    } catch (err) {
      setError(getFriendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-[#F8F7F2]">
      <div className="max-w-md w-full bg-white p-6 sm:p-8 rounded-2xl border border-[#E2E8E0] shadow-xs space-y-5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EEF7F0] border border-[#78B98A]/30 flex items-center justify-center text-[#2E7D4E] mx-auto">
          <MailCheck className="w-6 h-6" />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#18261E] tracking-tight">
            Verify Your Email Address
          </h1>
          <p className="text-xs text-[#5B6B60] leading-relaxed">
            {userEmail ? (
              <>
                A verification email was sent to <strong className="text-[#18261E]">{userEmail}</strong>.
              </>
            ) : (
              'Confirm your email verification link to activate full account security.'
            )}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {statusMessage && (
          <div className="p-3 rounded-xl bg-[#EEF7F0] border border-[#78B98A]/40 text-xs text-[#1B4D2F] flex items-center gap-2 text-left">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E7D4E]" />
            <span>{statusMessage}</span>
          </div>
        )}

        {isVerified ? (
          <Link
            href="/dashboard"
            className="w-full py-2.5 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2"
          >
            <span>Continue to Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleRefreshStatus}
              className="w-full py-2.5 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>I Have Verified — Refresh & Continue</span>
            </button>

            <button
              type="button"
              disabled={busy || cooldown > 0}
              onClick={handleResend}
              className="w-full py-2.5 rounded-xl bg-[#FAFBF9] hover:bg-[#EEF7F0] border border-[#E2E8E0] text-[#18261E] text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend Available in ${cooldown}s` : 'Resend Verification Email'}
            </button>
          </div>
        )}

        <div className="bg-[#FAFBF9] p-3 rounded-xl border border-[#E2E8E0] text-[11px] text-[#5B6B60] flex items-start gap-2 text-left">
          <ShieldCheck className="w-4 h-4 text-[#2E7D4E] shrink-0 mt-0.5" />
          <span>
            Google Sign-In accounts are automatically Gmail-verified. Email/Password users can also
            access their dashboard and verify anytime.
          </span>
        </div>

        <Link href="/dashboard" className="inline-block text-xs font-semibold text-[#2E7D4E] hover:underline">
          Skip for Now & Open Dashboard
        </Link>
      </div>
    </div>
  );
}
