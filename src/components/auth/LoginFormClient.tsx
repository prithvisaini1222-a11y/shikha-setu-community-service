'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { adminLoginAction, loginAction } from '@/actions/auth';
import { EducationPhotoSlideshow } from '@/components/auth/EducationPhotoSlideshow';
import {
  GoogleAuthSuccessPayload,
  GoogleSignInButton,
} from '@/components/auth/GoogleSignInButton';
import { signinImages } from '@/lib/auth/auth-carousel-images';
import { getFirebaseAuth, isFirebaseClientConfigured } from '@/lib/firebase/client';
import { UserRole } from '@prisma/client';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Leaf,
  BookOpen,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';

interface LoginFormClientProps {
  redirectUrl?: string;
  intendedRole?: string;
  initialMode?: 'standard' | 'admin';
  accessDenied?: boolean;
}

type PublicGoogleRole =
  | typeof UserRole.LEARNER
  | typeof UserRole.VOLUNTEER
  | typeof UserRole.DONOR;

export function LoginFormClient({
  redirectUrl = '',
  intendedRole = '',
  initialMode = 'standard',
  accessDenied = false,
}: LoginFormClientProps) {
  const router = useRouter();

  const [authMode, setAuthMode] = useState<'standard' | 'admin'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [error, setError] = useState<string | null>(
    accessDenied ? 'Administrator authorization is required to access that workspace.' : null
  );
  const [loginState, setLoginState] = useState<'idle' | 'signing-in' | 'success'>('idle');
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<GoogleAuthSuccessPayload | null>(
    null
  );
  const [selectedGoogleRole, setSelectedGoogleRole] = useState<PublicGoogleRole>(UserRole.LEARNER);
  const [googleClassLevel, setGoogleClassLevel] = useState('8');

  const handleModeSwitch = (mode: 'standard' | 'admin') => {
    setAuthMode(mode);
    setPendingGoogleAuth(null);
    setError(null);
    setLoginState('idle');
  };

  const completeRedirect = (destination: string) => {
    setLoginState('success');
    setTimeout(() => {
      router.push(destination);
      router.refresh();
    }, 650);
  };

  const handleStandardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginState !== 'idle') return;

    setError(null);
    setLoginState('signing-in');

    const fd = new FormData();
    fd.append('email', email);
    fd.append('password', password);
    if (redirectUrl) fd.append('redirectUrl', redirectUrl);

    try {
      const res = await loginAction(fd);
      if (!res?.error) {
        completeRedirect(
          res?.redirectTo || (res?.role ? `/dashboard/${res.role}` : '/dashboard')
        );
        return;
      }

      // If local password check failed, verify against Firebase Email/Password auth
      const auth = getFirebaseAuth();
      if (auth && res.error === 'Invalid email or password.') {
        try {
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          const idToken = await cred.user.getIdToken();
          const fbRes = await fetch('/api/auth/firebase-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              idToken,
              mode: 'login',
              redirectUrl,
            }),
          });
          const fbBody = await fbRes.json();
          if (fbRes.ok && fbBody?.success) {
            completeRedirect(fbBody.redirectTo || '/dashboard');
            return;
          }
          if (fbBody?.error) {
            setLoginState('idle');
            setError(fbBody.error);
            return;
          }
        } catch {
          // Fall back to returning standard login error
        }
      }

      setLoginState('idle');
      setError(res.error);
    } catch (err: any) {
      if (err?.message === 'NEXT_REDIRECT') return;
      setLoginState('idle');
      setError('Authentication failed. Please check your credentials.');
    }
  };

  const handleGoogleSuccess = async (payload: GoogleAuthSuccessPayload) => {
    setError(null);
    setLoginState('signing-in');
    try {
      const res = await fetch('/api/auth/firebase-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: payload.idToken,
          mode: 'login',
          redirectUrl,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setLoginState('idle');
        setError(body?.error || 'Google sign-in failed.');
        return;
      }
      if (body?.needsRoleSelection) {
        setLoginState('idle');
        setPendingGoogleAuth(payload);
        return;
      }
      completeRedirect(body?.redirectTo || '/dashboard');
    } catch {
      setLoginState('idle');
      setError('Unable to verify Google authentication with server.');
    }
  };

  const handleCompleteGoogleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleAuth || loginState !== 'idle') return;

    setError(null);
    setLoginState('signing-in');
    try {
      const res = await fetch('/api/auth/firebase-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: pendingGoogleAuth.idToken,
          mode: 'register',
          role: selectedGoogleRole,
          classLevel: Number(googleClassLevel) || 8,
          consentAccepted: true,
          redirectUrl,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setLoginState('idle');
        setError(body?.error || 'Unable to finish Google account setup.');
        return;
      }
      completeRedirect(body?.redirectTo || '/dashboard');
    } catch {
      setLoginState('idle');
      setError('Unable to finish Google account setup.');
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginState !== 'idle') return;

    setError(null);
    setLoginState('signing-in');

    const fd = new FormData();
    fd.append('email', adminEmail);
    fd.append('password', adminPassword);
    if (redirectUrl) fd.append('redirectUrl', redirectUrl);

    try {
      const res = await adminLoginAction(fd);
      if (res?.error) {
        setLoginState('idle');
        setError(res.error);
        return;
      }

      completeRedirect(res?.redirectTo || '/dashboard/admin');
    } catch (err: any) {
      if (err?.message === 'NEXT_REDIRECT') return;
      setLoginState('idle');
      setError('Administrator verification failed. Please confirm your credentials.');
    }
  };

  const registerParams = new URLSearchParams();
  if (redirectUrl) registerParams.set('redirect', redirectUrl);
  if (intendedRole) registerParams.set('role', intendedRole);
  const registerHref = registerParams.toString()
    ? `/auth/register?${registerParams.toString()}`
    : '/auth/register';

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#F8F7F2] text-[#25352B] flex items-center justify-center p-4 sm:p-6 lg:p-10 selection:bg-[#EEF7F0] selection:text-[#2E7D4E] relative">
      {loginState === 'success' && (
        <div className="fixed inset-0 z-50 bg-[#F8F7F2]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-sm w-full bg-white p-8 rounded-3xl border border-[#E2E8E0] shadow-xl flex flex-col items-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#2E7D4E] text-white flex items-center justify-center shadow-md">
              {authMode === 'admin' ? (
                <ShieldCheck className="w-7 h-7" />
              ) : (
                <Leaf className="w-7 h-7 fill-current" />
              )}
            </div>
            <h3 className="text-lg font-bold text-[#18261E] tracking-tight">
              {authMode === 'admin' ? 'Verifying Admin Permissions...' : 'Signing you in...'}
            </h3>
          </div>
        </div>
      )}

      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-white border border-[#E2E8E0] shadow-sm overflow-hidden">
        {/* LEFT COLUMN: Clean Branding + Independent Sign In Carousel */}
        <div className="lg:col-span-6 bg-gradient-to-b from-[#F2F7F3] via-[#FAFBF9] to-[#EEF7F0] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-[#E2E8E0]">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-[#2E7D4E] text-white flex items-center justify-center shadow-xs group-hover:bg-[#24663F] transition-colors">
                <Leaf className="w-4.5 h-4.5 fill-current" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#18261E]">
                Shiksha<span className="text-[#2E7D4E]">Setu</span>
              </span>
            </Link>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#18261E] tracking-tight leading-tight">
                {authMode === 'admin' ? 'Governance Portal' : 'Welcome Back'}
              </h1>
              <p className="text-xs sm:text-sm text-[#4E5C53] leading-relaxed">
                {authMode === 'admin'
                  ? 'Verified administrative access for platform oversight and child-safety compliance.'
                  : 'Continue your learning journey with ShikshaSetu.'}
              </p>
            </div>
          </div>

          <div className="h-52 sm:h-68 lg:h-76 w-full rounded-2xl border border-[#E2E8E0] overflow-hidden shadow-xs relative bg-[#E6ECE7]">
            <EducationPhotoSlideshow
              slides={signinImages}
              ariaLabel="Student classroom study and learning slideshow"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* RIGHT COLUMN: Standard Sign In OR Google Role Setup OR Dedicated Admin Login */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-5">
            {authMode === 'standard' && pendingGoogleAuth ? (
              <form onSubmit={handleCompleteGoogleOnboarding} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-[#18261E]">Complete Google Sign-In</h2>
                  <p className="text-xs text-[#5B6B60]">
                    Signed in as <strong>{pendingGoogleAuth.email}</strong>. Choose your public
                    ShikshaSetu role to get started.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 text-xs">
                  {[
                    { role: UserRole.LEARNER, label: 'Student / Learner', icon: BookOpen },
                    { role: UserRole.VOLUNTEER, label: 'Volunteer / Teacher', icon: GraduationCap },
                    { role: UserRole.DONOR, label: 'Donor / Sponsor', icon: HeartHandshake },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = selectedGoogleRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => setSelectedGoogleRole(item.role)}
                        className={`p-3 rounded-xl border flex items-center gap-2.5 text-left font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#EEF7F0] border-[#2E7D4E] text-[#14532D]'
                            : 'bg-[#FAFBF9] border-[#E2E8E0] text-[#18261E]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#2E7D4E]" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedGoogleRole === UserRole.LEARNER && (
                  <div>
                    <label className="block text-xs font-semibold text-[#18261E] mb-1">
                      Class Level
                    </label>
                    <select
                      value={googleClassLevel}
                      onChange={(e) => setGoogleClassLevel(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] text-xs font-medium"
                    >
                      <option value="6">Class 6</option>
                      <option value="7">Class 7</option>
                      <option value="8">Class 8</option>
                      <option value="9">Class 9</option>
                      <option value="10">Class 10</option>
                    </select>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingGoogleAuth(null)}
                    className="px-4 h-10 rounded-xl border border-[#E2E8E0] text-xs font-semibold text-[#5B6B60] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loginState !== 'idle'}
                    className="flex-1 h-10 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue to Workspace
                  </button>
                </div>
              </form>
            ) : authMode === 'standard' ? (
              <>
                <h2 className="text-2xl font-bold text-[#18261E] tracking-tight">Sign In</h2>

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleStandardSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#18261E] block">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#8E9990] absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E2E8E0] focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 outline-none text-xs sm:text-sm text-[#18261E] transition-all bg-[#FAFBF9] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#18261E]">Password</label>
                      <Link
                        href="/auth/forgot-password"
                        className="text-xs text-[#2E7D4E] hover:underline font-semibold"
                      >
                        Forgot Password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8E9990] absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-10 pl-10 pr-10 rounded-xl border border-[#E2E8E0] focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 outline-none text-xs sm:text-sm text-[#18261E] transition-all bg-[#FAFBF9] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3 text-[#8E9990] hover:text-[#18261E] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginState !== 'idle'}
                    className="w-full h-11 rounded-xl font-semibold text-xs sm:text-sm shadow-xs transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer bg-[#2E7D4E] hover:bg-[#24663F] text-white disabled:opacity-75"
                  >
                    {loginState === 'signing-in' ? (
                      <span>Signing in...</span>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {isFirebaseClientConfigured() && (
                    <>
                      <div className="relative flex items-center py-0.5">
                        <div className="grow border-t border-[#E2E8E0]" />
                        <span className="px-3 text-[11px] font-medium text-[#8E9990]">or</span>
                        <div className="grow border-t border-[#E2E8E0]" />
                      </div>

                      <GoogleSignInButton
                        label="Continue with Google"
                        disabled={loginState !== 'idle'}
                        onSuccess={handleGoogleSuccess}
                        onError={(msg) => setError(msg)}
                      />
                    </>
                  )}

                  {/* Quick Role Guidance — Strictly Student, Volunteer, Donor */}
                  <div className="pt-3 border-t border-[#E2E8E0]/80 space-y-2">
                    <span className="text-[11px] font-semibold text-[#5B6B60] block">
                      Quick Role Guidance:
                    </span>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('aarav.learner@shikshasetu.org');
                          setPassword('demo1234');
                        }}
                        className="py-2 px-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#78B98A] text-[#18261E] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                        <span>Student</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('priya.volunteer@shikshasetu.org');
                          setPassword('demo1234');
                        }}
                        className="py-2 px-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#78B98A] text-[#18261E] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <GraduationCap className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                        <span>Volunteer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('rajesh.donor@shikshasetu.org');
                          setPassword('demo1234');
                        }}
                        className="py-2 px-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:border-[#78B98A] text-[#18261E] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <HeartHandshake className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                        <span>Donor</span>
                      </button>
                    </div>
                  </div>
                </form>

                <div className="pt-3 border-t border-[#E2E8E0]/60 flex flex-col items-center gap-2.5 text-center text-xs text-[#5B6B60]">
                  <div>
                    New to ShikshaSetu?{' '}
                    <Link href={registerHref} className="font-bold text-[#2E7D4E] hover:underline">
                      Create Account
                    </Link>
                  </div>

                  {/* Subtle, Dedicated Admin Login Selector */}
                  <button
                    type="button"
                    data-testid="open-admin-login"
                    onClick={() => handleModeSwitch('admin')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8E0] bg-[#FAFBF9] hover:border-[#2E7D4E]/50 hover:bg-[#EEF7F0]/60 text-[11px] font-semibold text-[#3C4D42] hover:text-[#1B4D2F] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D4E]" />
                    <span>Admin Login</span>
                  </button>
                </div>
              </>
            ) : (
              /* DEDICATED ADMIN LOGIN VIEW */
              <div data-testid="admin-login-panel" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('standard')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6B60] hover:text-[#18261E] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Standard Sign In</span>
                  </button>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF7F0] border border-[#78B98A]/40 text-[11px] font-bold text-[#1B4D2F]">
                    <ShieldCheck className="w-3 h-3" />
                    Restricted Access
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="text-2xl font-bold text-[#18261E] tracking-tight">Admin Login</h2>
                  <p className="text-xs text-[#5B6B60]">
                    Sign in with credentials provisioned by your Super Admin.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleAdminSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-email"
                      className="text-xs font-semibold text-[#18261E] block"
                    >
                      Admin Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#8E9990] absolute left-3.5 top-3" />
                      <input
                        id="admin-email"
                        name="adminEmail"
                        type="email"
                        required
                        autoComplete="username"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="administrator@shikshasetu.org"
                        className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E2E8E0] focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 outline-none text-xs sm:text-sm text-[#18261E] transition-all bg-[#FAFBF9] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="admin-password"
                        className="text-xs font-semibold text-[#18261E]"
                      >
                        Password
                      </label>
                      <Link
                        href="/auth/reset-password"
                        className="text-[11px] text-[#2E7D4E] hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <KeyRound className="w-3 h-3" />
                        Have Invite / Reset Token?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8E9990] absolute left-3.5 top-3" />
                      <input
                        id="admin-password"
                        name="adminPassword"
                        type={showAdminPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-10 pl-10 pr-10 rounded-xl border border-[#E2E8E0] focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 outline-none text-xs sm:text-sm text-[#18261E] transition-all bg-[#FAFBF9] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                        className="absolute right-3.5 top-3 text-[#8E9990] hover:text-[#18261E] cursor-pointer"
                        aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                      >
                        {showAdminPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginState !== 'idle'}
                    className="w-full h-11 rounded-xl font-semibold text-xs sm:text-sm shadow-xs transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer bg-[#18261E] hover:bg-[#2E7D4E] text-white disabled:opacity-75"
                  >
                    {loginState === 'signing-in' ? (
                      <span>Verifying Credentials...</span>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] text-[11px] text-[#5B6B60] leading-relaxed">
                  Admin accounts cannot be self-registered. Credentials, active status, and module
                  permissions are verified on the server and controlled exclusively by the Super
                  Admin.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
