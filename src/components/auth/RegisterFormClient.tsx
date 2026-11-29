'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@prisma/client';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { registerAction } from '@/actions/auth';
import { EducationPhotoSlideshow } from '@/components/auth/EducationPhotoSlideshow';
import {
  GoogleAuthSuccessPayload,
  GoogleSignInButton,
} from '@/components/auth/GoogleSignInButton';
import { joinImages } from '@/lib/auth/auth-carousel-images';
import {
  getFirebaseAuth,
  getFriendlyFirebaseAuthError,
  isFirebaseClientConfigured,
} from '@/lib/firebase/client';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Lock,
  Mail,
  User,
} from 'lucide-react';

type PublicRole = typeof UserRole.LEARNER | typeof UserRole.VOLUNTEER | typeof UserRole.DONOR;

function parseInitialRole(param?: string | null): PublicRole {
  const norm = (param || '').trim().toUpperCase();
  if (norm === 'LEARNER' || norm === 'STUDENT') return UserRole.LEARNER;
  if (norm === 'DONOR' || norm === 'SPONSOR') return UserRole.DONOR;
  if (norm === 'VOLUNTEER' || norm === 'TEACHER') return UserRole.VOLUNTEER;
  return UserRole.LEARNER;
}

interface RegisterFormClientProps {
  initialRole?: string;
  redirectUrl?: string;
}

export function RegisterFormClient({
  initialRole = '',
  redirectUrl = '',
}: RegisterFormClientProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<PublicRole>(() => parseInitialRole(initialRole));
  const [showPassword, setShowPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');
  const [consentChecked, setConsentChecked] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  useEffect(() => {
    if (initialRole) {
      setSelectedRole(parseInitialRole(initialRole));
    }
  }, [initialRole]);

  const handleGoogleRegister = async (payload: GoogleAuthSuccessPayload) => {
    if (selectedRole === UserRole.LEARNER && !consentChecked) {
      setError('Please confirm the child-safe learning consent box to continue.');
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch('/api/auth/firebase-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken: payload.idToken,
            mode: 'register',
            role: selectedRole,
            consentAccepted: consentChecked,
            redirectUrl,
          }),
        });
        const body = await res.json();
        if (!res.ok) {
          setError(body?.error || 'Google registration could not be completed.');
          return;
        }
        router.push(body?.redirectTo || '/dashboard');
        router.refresh();
      } catch {
        setError('Unable to complete Google sign-up. Please try again.');
      }
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (passwordValue.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (selectedRole === UserRole.LEARNER && !consentChecked) {
      setError('Please confirm the child-safe learning consent box to continue.');
      return;
    }

    const formData = new FormData(e.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();

    startTransition(async () => {
      const auth = getFirebaseAuth();
      if (auth) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, passwordValue);
          if (name) {
            await updateProfile(cred.user, { displayName: name }).catch(() => {});
          }
          await sendEmailVerification(cred.user).catch(() => {});
          const idToken = await cred.user.getIdToken();

          const sessionRes = await fetch('/api/auth/firebase-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              idToken,
              mode: 'register',
              role: selectedRole,
              name,
              consentAccepted: consentChecked,
              classLevel: formData.get('classLevel')
                ? Number(formData.get('classLevel'))
                : undefined,
              skills: formData.get('skills') || undefined,
              subjects: formData.get('subjects') || undefined,
              classes: formData.get('classes') || undefined,
              experienceYears: formData.get('experienceYears')
                ? Number(formData.get('experienceYears'))
                : undefined,
              redirectUrl,
            }),
          });

          const sessionBody = await sessionRes.json();
          if (sessionRes.ok && sessionBody?.success) {
            if (sessionBody.requiresEmailVerification) {
              router.push('/auth/verify-email');
            } else {
              router.push(sessionBody.redirectTo || '/dashboard');
            }
            router.refresh();
            return;
          }
          setError(sessionBody?.error || 'Registration failed.');
          return;
        } catch (err: any) {
          const code = String(err?.code || '');
          // If Firebase Email/Password sign-in isn't enabled yet in console, fall back cleanly
          if (code !== 'auth/operation-not-allowed') {
            setError(getFriendlyFirebaseAuthError(err));
            return;
          }
        }
      }

      const res = await registerAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  };

  const roleConfigs: Array<{
    role: PublicRole;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { role: UserRole.LEARNER, label: 'Student / Learner', icon: BookOpen },
    { role: UserRole.VOLUNTEER, label: 'Volunteer / Teacher', icon: GraduationCap },
    { role: UserRole.DONOR, label: 'Donor / Sponsor', icon: HeartHandshake },
  ];

  const signInHref = redirectUrl
    ? `/auth/login?redirect=${encodeURIComponent(redirectUrl)}`
    : '/auth/login';

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#F8F7F2] text-[#25352B] flex items-center justify-center p-4 sm:p-6 lg:p-10 selection:bg-[#EEF7F0] selection:text-[#2E7D4E]">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-[48fr_52fr] rounded-3xl bg-white border border-[#E2E8E0] shadow-sm overflow-hidden">
        {/* LEFT COLUMN (~48%): Concise Branding + Join-Specific 5-Image Carousel */}
        <div className="bg-gradient-to-b from-[#F2F7F3] via-[#FAFBF9] to-[#EEF7F0] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-[#E2E8E0]">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-[#2E7D4E] text-white flex items-center justify-center shadow-xs group-hover:bg-[#24663F] transition-colors">
                <Leaf className="w-4.5 h-4.5 fill-current" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#18261E]">
                Shiksha<span className="text-[#2E7D4E]">Setu</span>
              </span>
            </Link>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#18261E] tracking-tight leading-tight">
                Be Part of Something Meaningful.
              </h1>
              <p className="text-xs sm:text-sm text-[#4E5C53] leading-relaxed">
                Learn, teach and support education through one connected community.
              </p>
            </div>

            <ul className="space-y-1.5 text-xs text-[#25352B] font-medium">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D4E] shrink-0" />
                <span>Learn and grow.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D4E] shrink-0" />
                <span>Teach and share.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D4E] shrink-0" />
                <span>Support education.</span>
              </li>
            </ul>
          </div>

          <div className="h-52 sm:h-64 lg:h-72 w-full rounded-2xl border border-[#E2E8E0] overflow-hidden shadow-xs relative bg-[#E6ECE7]">
            <EducationPhotoSlideshow
              slides={joinImages}
              ariaLabel="Community teaching, mentoring, and educational support slideshow"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* RIGHT COLUMN (~52%): Clean Compact Registration Form */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-white">
          <div className="max-w-lg w-full mx-auto space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18261E] tracking-tight">
                Create Your Account
              </h2>
              <p className="text-xs sm:text-sm text-[#5B6B60]">
                Choose how you want to join ShikshaSetu.
              </p>
            </div>

            {/* Strictly 3 Public Role Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {roleConfigs.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => {
                      setSelectedRole(item.role);
                      setError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-[#2E7D4E] bg-[#EEF7F0] ring-1 ring-[#2E7D4E] text-[#14532D]'
                        : 'border-[#E2E8E0] bg-[#FAFBF9] hover:bg-white hover:border-[#81C784] text-[#25352B]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-[#2E7D4E] text-white' : 'bg-white border border-[#E2E8E0] text-[#4E5C53]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold leading-snug">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <input type="hidden" name="role" value={selectedRole} />
              <input type="hidden" name="redirectUrl" value={redirectUrl} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#18261E]">
                    {selectedRole === UserRole.DONOR ? 'Full Name / Organisation' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[#8E9990] absolute left-3 top-3" />
                    <input
                      type="text"
                      name="name"
                      required
                      minLength={2}
                      placeholder={selectedRole === UserRole.DONOR ? 'Name or organisation' : 'Enter full name'}
                      className="w-full h-10 pl-9 pr-3 text-xs border border-[#E2E8E0] rounded-xl focus:outline-none focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 bg-[#FAFBF9] focus:bg-white text-[#18261E]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#18261E]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#8E9990] absolute left-3 top-3" />
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="name@example.com"
                      className="w-full h-10 pl-9 pr-3 text-xs border border-[#E2E8E0] rounded-xl focus:outline-none focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 bg-[#FAFBF9] focus:bg-white text-[#18261E]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#18261E]">Password</label>
                  <span className="text-[10.5px] text-[#5B6B60]">Minimum 6 characters</span>
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-[#8E9990] absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    value={passwordValue}
                    onChange={(e) => setPasswordValue(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full h-10 pl-9 pr-10 text-xs border border-[#E2E8E0] rounded-xl focus:outline-none focus:border-[#2E7D4E] focus:ring-2 focus:ring-[#2E7D4E]/15 bg-[#FAFBF9] focus:bg-white text-[#18261E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-3 text-[#8E9990] hover:text-[#18261E] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {selectedRole === UserRole.LEARNER && (
                <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#18261E] mb-1">
                      Class
                    </label>
                    <select
                      name="classLevel"
                      defaultValue="8"
                      className="w-full h-10 px-3 text-xs bg-white border border-[#E2E8E0] rounded-xl focus:outline-none focus:border-[#2E7D4E] text-[#18261E] font-medium"
                    >
                      <option value="6">Class 6</option>
                      <option value="7">Class 7</option>
                      <option value="8">Class 8</option>
                      <option value="9">Class 9</option>
                      <option value="10">Class 10</option>
                    </select>
                  </div>

                  <label className="flex items-start gap-2 text-[11px] text-[#4E5C53] cursor-pointer">
                    <input
                      type="checkbox"
                      name="consentAccepted"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 rounded border-[#C5D1C7] text-[#2E7D4E] focus:ring-[#2E7D4E]"
                    />
                    <span>I confirm guardian/child-safe consent for student learning access.</span>
                  </label>
                </div>
              )}

              {selectedRole === UserRole.VOLUNTEER && (
                <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#18261E] mb-1">
                        Teaching Subjects
                      </label>
                      <input
                        type="text"
                        name="subjects"
                        required
                        placeholder="e.g. Mathematics, Science"
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8E0] rounded-lg focus:outline-none focus:border-[#2E7D4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#18261E] mb-1">
                        Relevant Skills
                      </label>
                      <input
                        type="text"
                        name="skills"
                        placeholder="e.g. Problem Solving, Hindi"
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8E0] rounded-lg focus:outline-none focus:border-[#2E7D4E]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#18261E] mb-1">
                        Preferred Classes
                      </label>
                      <input
                        type="text"
                        name="classes"
                        defaultValue="6,7,8"
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8E0] rounded-lg focus:outline-none focus:border-[#2E7D4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#18261E] mb-1">
                        Experience (Years, optional)
                      </label>
                      <input
                        type="number"
                        name="experienceYears"
                        min={0}
                        max={50}
                        defaultValue={1}
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8E0] rounded-lg focus:outline-none focus:border-[#2E7D4E]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedRole === UserRole.DONOR && (
                <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                  <label className="block text-[11px] font-semibold text-[#18261E] mb-1">
                    Donor Type
                  </label>
                  <select
                    name="donorType"
                    defaultValue="Individual"
                    className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8E0] rounded-lg focus:outline-none focus:border-[#2E7D4E] text-[#18261E]"
                  >
                    <option value="Individual">Individual Supporter</option>
                    <option value="Organisation">Organisation / CSR</option>
                    <option value="Community">Community Group</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={isPending}
                className="w-full h-11 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>{isPending ? 'Creating Account...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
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
                    disabled={isPending}
                    onSuccess={handleGoogleRegister}
                    onError={(msg) => setError(msg)}
                  />
                </>
              )}

              <p className="text-[11px] text-[#5B6B60] text-center">
                By creating an account, you agree to our{' '}
                <Link href="/about" className="text-[#2E7D4E] font-semibold hover:underline">
                  Terms and Privacy Policy
                </Link>
                .
              </p>
            </form>

            <div className="pt-3 border-t border-[#E2E8E0] text-center text-xs text-[#5B6B60]">
              Already have an account?{' '}
              <Link href={signInHref} className="font-bold text-[#2E7D4E] hover:underline">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
