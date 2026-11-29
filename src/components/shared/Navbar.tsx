'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { logoutAction } from '@/actions/auth';
import { AuthSessionUser } from '@/lib/auth/session';
import { AdminModuleId, hasAdminModulePermission, isSuperAdminRole } from '@/lib/admin/permissions';
import { RouteProgressIndicator } from '@/components/ui/RouteProgressIndicator';
import { buildAskSetuHref, getActiveLearningContext } from '@/lib/ai/active-context';
import { getFirebaseAuth } from '@/lib/firebase/client';
import {
  BookOpen,
  GraduationCap,
  HeartHandshake,
  Layers,
  BarChart3,
  Menu,
  X,
  LogOut,
  Bell,
  Shield,
  Building2,
  Calendar,
  MessageSquare,
  MessageCircle,
  Leaf,
  ChevronDown,
  User,
  Settings,
  ShieldCheck,
  CheckCircle2,
  Info,
  HelpCircle,
  Users,
  FileText,
  ClipboardCheck,
  History,
} from 'lucide-react';
import { UserRole } from '@prisma/client';

interface NavbarProps {
  currentUser: AuthSessionUser | null;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function Navbar({ currentUser }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const isSignInRoute =
    pathname === '/auth/login' ||
    pathname === '/login' ||
    pathname === '/auth/forgot-password' ||
    pathname === '/auth/reset-password';
  const isJoinRoute = pathname === '/auth/register';
  const isAuthPage = isSignInRoute || isJoinRoute;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 15);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  const getNavLinks = (): NavItem[] => {
    // Public visitors and auth pages share the clean public informational links
    if (isAuthPage || !currentUser) {
      return [
        { label: 'About', href: '/about', icon: Info },
        { label: 'How It Works', href: '/#how-it-works', icon: HelpCircle },
        { label: 'Impact', href: '/impact', icon: BarChart3 },
        { label: 'Contact', href: '/contact', icon: MessageSquare },
      ];
    }

    switch (currentUser.role) {
      case UserRole.LEARNER:
        return [
          { label: 'Dashboard', href: '/dashboard/learner', icon: Layers },
          { label: 'Class Syllabus', href: `/learn/${currentUser.classLevel || 8}`, icon: BookOpen },
          { label: 'My Learning', href: '/dashboard/learner?section=my-learning', icon: GraduationCap },
          { label: 'Practice', href: '/learner/practice', icon: BarChart3 },
          { label: 'Ask Setu', href: '/learner/ask-doubt', icon: MessageCircle },
          { label: 'Profile', href: '/dashboard/learner?section=profile', icon: User },
        ];

      case UserRole.VOLUNTEER:
        return [
          { label: 'Dashboard', href: '/dashboard/volunteer', icon: Layers },
          { label: 'Opportunities', href: '/dashboard/volunteer?tab=opportunities', icon: BookOpen },
          { label: 'My Applications', href: '/dashboard/volunteer?tab=contributions', icon: ClipboardCheck },
          { label: 'Teaching Sessions', href: '/teach/sessions', icon: Calendar },
          { label: 'Resources', href: '/dashboard/volunteer?tab=doubts', icon: GraduationCap },
          { label: 'Impact', href: '/impact', icon: BarChart3 },
          { label: 'Profile', href: '/dashboard/volunteer?tab=profile', icon: User },
        ];

      case UserRole.DONOR:
        return [
          { label: 'Dashboard', href: '/dashboard/donor', icon: Layers },
          { label: 'Explore Needs', href: '/needs', icon: BookOpen },
          { label: 'My Donations', href: '/dashboard/donor?tab=donations', icon: HeartHandshake },
          { label: 'Donation History', href: '/dashboard/donor?tab=history', icon: History },
          { label: 'Impact', href: '/impact', icon: BarChart3 },
          { label: 'Profile', href: '/dashboard/donor?tab=profile', icon: User },
        ];

      case UserRole.ADMIN: {
        const adminLinks: Array<NavItem & { moduleId: AdminModuleId }> = [
          { label: 'Dashboard', href: '/dashboard/admin', icon: Shield, moduleId: 'overview' },
          { label: 'Users', href: '/dashboard/admin?tab=users', icon: Users, moduleId: 'users' },
          { label: 'Students', href: '/dashboard/admin?tab=learners', icon: BookOpen, moduleId: 'learners' },
          { label: 'Volunteers', href: '/dashboard/admin?tab=volunteers', icon: GraduationCap, moduleId: 'volunteers' },
          { label: 'Donors', href: '/dashboard/admin?tab=donors', icon: HeartHandshake, moduleId: 'donors' },
          { label: 'Institutions', href: '/dashboard/admin?tab=institutions', icon: Building2, moduleId: 'institutions' },
          { label: 'Content', href: '/dashboard/admin?tab=curriculum', icon: Layers, moduleId: 'curriculum' },
          { label: 'Verification', href: '/dashboard/admin?tab=verification', icon: ShieldCheck, moduleId: 'verification' },
          { label: 'Reports', href: '/dashboard/admin?tab=reports', icon: FileText, moduleId: 'reports' },
          { label: 'Settings', href: '/dashboard/admin?tab=settings', icon: Settings, moduleId: 'settings' },
          { label: 'Admin Team', href: '/dashboard/admin?tab=admin_team', icon: ShieldCheck, moduleId: 'admin_team' },
        ];
        return adminLinks.filter((item) => hasAdminModulePermission(currentUser, item.moduleId));
      }

      case UserRole.INSTITUTION:
        return [
          { label: 'Dashboard', href: '/dashboard/institution', icon: Building2 },
          { label: 'Sessions', href: '/teach/sessions', icon: Calendar },
          { label: 'Impact', href: '/impact', icon: BarChart3 },
        ];

      default:
        return [
          { label: 'About', href: '/about', icon: Info },
          { label: 'How It Works', href: '/#how-it-works', icon: HelpCircle },
          { label: 'Impact', href: '/impact', icon: BarChart3 },
          { label: 'Contact', href: '/contact', icon: MessageSquare },
        ];
    }
  };

  const navLinks = getNavLinks();

  const getRoleDisplay = (user: AuthSessionUser) => {
    switch (user.role) {
      case UserRole.LEARNER:
        return `Student • Class ${user.classLevel || 8}`;
      case UserRole.VOLUNTEER:
        return 'Volunteer / Teacher';
      case UserRole.DONOR:
        return 'Donor / Sponsor';
      case UserRole.INSTITUTION:
        return 'Institution (Managed)';
      case UserRole.ADMIN:
        return isSuperAdminRole(user.adminRole)
          ? 'Super Admin'
          : user.adminRole || 'Administrator';
    }
  };

  const isNavItemActive = (itemHref: string) => {
    const cleanHref = itemHref.split('?')[0].split('#')[0];
    if (!cleanHref || cleanHref === '/') return pathname === '/';
    return pathname === cleanHref || (cleanHref !== '/dashboard' && pathname.startsWith(cleanHref) && !itemHref.includes('?'));
  };

  return (
    <>
      <RouteProgressIndicator />
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#E2E8E0] shadow-2xs'
          : 'bg-[#F8F7F2]/95 backdrop-blur-sm border-b border-[#E2E8E0]/80'
          }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[76px] gap-3">
            {/* Left: Brand Logo */}
            <div className="flex items-center shrink-0">
              <Link href="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-[#2E7D4E] text-white flex items-center justify-center font-bold text-lg shadow-2xs group-hover:bg-[#24663F] transition-colors">
                  <Leaf className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <span className="text-lg font-extrabold tracking-tight text-[#18261E] flex items-center">
                    Shiksha<span className="text-[#2E7D4E]">Setu</span>
                  </span>
                  <span className="block text-[9px] font-semibold text-[#5B6B60] tracking-wider uppercase">
                    Learn • Teach • Support
                  </span>
                </div>
              </Link>
            </div>

            {/* Center: Role-Aware & Public Navigation */}
            {navLinks.length > 0 && (
              <nav
                className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
                aria-label="Primary navigation"
              >
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = isNavItemActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-150 relative shrink-0 ${isActive
                        ? 'bg-[#EEF7F0] text-[#2E7D4E] font-bold'
                        : 'text-[#5B6B60] hover:text-[#18261E] hover:bg-[#EEF7F0]/50'
                        }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 ${isActive ? 'text-[#2E7D4E]' : 'text-[#8E9990]'}`}
                      />
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="absolute -bottom-[1px] left-2.5 right-2.5 h-[2px] bg-[#2E7D4E] rounded-full" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}

            {/* Right: Contextual Auth Actions OR Role-Scoped Controls */}
            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              {isSignInRoute ? (
                <Link
                  href="/auth/register"
                  className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white font-semibold text-xs shadow-2xs transition-colors"
                >
                  Join ShikshaSetu
                </Link>
              ) : isJoinRoute ? (
                <Link
                  href="/auth/login"
                  className="px-4 py-2 rounded-xl border border-[#D4DFD5] bg-white hover:bg-[#EEF7F0]/50 text-[#18261E] font-semibold text-xs transition-colors"
                >
                  Sign In
                </Link>
              ) : currentUser ? (
                <>
                  {currentUser.role === UserRole.LEARNER && (
                    <button
                      type="button"
                      onClick={() => {
                        const activeCtx = pathname.startsWith('/learn')
                          ? getActiveLearningContext()
                          : null;
                        router.push(buildAskSetuHref(activeCtx));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF7F0] hover:bg-[#2E7D4E] text-[#2E7D4E] hover:text-white font-semibold text-xs border border-[#C6E6CD] transition-colors cursor-pointer"
                      title="Ask Setu learning assistant"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Ask Setu</span>
                    </button>
                  )}

                  {/* Notifications */}
                  <div className="relative" ref={notificationsRef}>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(!notificationsOpen)}
                      className="p-2 text-[#5B6B60] hover:text-[#18261E] hover:bg-[#EEF7F0] rounded-xl transition-colors relative cursor-pointer"
                      title="Notifications"
                      aria-label="Notifications"
                    >
                      <Bell className="w-4 h-4" />
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#2E7D4E] rounded-full ring-2 ring-white" />
                    </button>

                    {notificationsOpen && (
                      <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-[#E2E8E0] shadow-xl p-4 space-y-3 z-50">
                        <div className="flex items-center justify-between border-b border-[#E2E8E0] pb-2">
                          <span className="text-xs font-bold text-[#18261E] uppercase tracking-wider">
                            Notifications
                          </span>
                          <span className="text-[10px] text-[#2E7D4E] font-bold bg-[#EEF7F0] px-2 py-0.5 rounded-full border border-[#C6E6CD]">
                            Active
                          </span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                            <p className="font-semibold text-[#18261E]">
                              {currentUser.role === UserRole.ADMIN
                                ? 'Review pending verification queue'
                                : currentUser.role === UserRole.LEARNER
                                  ? `Class ${currentUser.classLevel || 8} practice sets ready`
                                  : currentUser.role === UserRole.VOLUNTEER
                                    ? 'Teaching schedule & student requests updated'
                                    : 'Classroom resource needs updated'}
                            </p>
                            <p className="text-[#5B6B60] text-[11px] mt-0.5">
                              {currentUser.name} • {getRoleDisplay(currentUser)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Authenticated User Dropdown */}
                  <div className="relative" ref={profileRef}>
                    <button
                      type="button"
                      onClick={() => setProfileOpen(!profileOpen)}
                      className={`flex items-center gap-2 py-1.5 px-3 rounded-xl border transition-colors cursor-pointer ${profileOpen
                        ? 'bg-[#EEF7F0] border-[#78B98A] text-[#18261E]'
                        : 'bg-white border-[#E2E8E0] hover:bg-[#FAFBF9] text-[#18261E]'
                        }`}
                      aria-label="User Profile"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#EEF7F0] text-[#2E7D4E] flex items-center justify-center font-bold text-xs border border-[#C6E6CD]">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="text-left hidden xl:block">
                        <span className="text-xs font-bold text-[#18261E] block leading-tight">
                          {currentUser.name}
                        </span>
                        <span className="text-[10px] text-[#5B6B60] block leading-tight">
                          {getRoleDisplay(currentUser)}
                        </span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8E9990]" />
                    </button>

                    {profileOpen && (
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E2E8E0] shadow-xl p-2 z-50">
                        <div className="px-3 py-2.5 border-b border-[#E2E8E0] mb-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#18261E] truncate">
                              {currentUser.name}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2E7D4E] bg-[#EEF7F0] px-2 py-0.5 rounded-full border border-[#C6E6CD] shrink-0">
                              <CheckCircle2 className="w-3 h-3" />
                              Active
                            </span>
                          </div>
                          <span className="text-[11px] text-[#5B6B60] mt-0.5 block">
                            {getRoleDisplay(currentUser)}
                          </span>
                        </div>

                        <div className="space-y-0.5">
                          {currentUser.role === UserRole.LEARNER && (
                            <Link
                              href="/dashboard/learner?chooseClass=true"
                              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#2E7D4E] bg-[#EEF7F0]/60 hover:bg-[#EEF7F0] transition-colors"
                            >
                              <GraduationCap className="w-4 h-4 text-[#2E7D4E]" />
                              <span>Change Class</span>
                            </Link>
                          )}

                          <Link
                            href={
                              currentUser.role === UserRole.LEARNER
                                ? '/dashboard/learner?section=profile'
                                : currentUser.role === UserRole.ADMIN
                                  ? '/dashboard/admin?tab=settings'
                                  : `/dashboard/${currentUser.role.toLowerCase()}?tab=profile`
                            }
                            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#18261E] hover:bg-[#EEF7F0] hover:text-[#2E7D4E] transition-colors"
                          >
                            <User className="w-4 h-4 text-[#8E9990]" />
                            <span>My Profile</span>
                          </Link>

                          <Link
                            href="/about"
                            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#18261E] hover:bg-[#EEF7F0] hover:text-[#2E7D4E] transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4 text-[#8E9990]" />
                            <span>Privacy &amp; Safeguards</span>
                          </Link>
                        </div>

                        <div className="pt-1 mt-1 border-t border-[#E2E8E0]">
                          <form action={logoutAction}>
                            <button
                              type="submit"
                              onClick={() => {
                                getFirebaseAuth()?.signOut().catch(() => {});
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer text-left"
                            >
                              <LogOut className="w-4 h-4 text-[#DC2626]" />
                              <span>Sign Out</span>
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    href="/auth/login"
                    className="px-4 py-2 text-xs font-semibold text-[#18261E] hover:text-[#2E7D4E] transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white font-semibold text-xs shadow-2xs transition-colors"
                  >
                    Join ShikshaSetu
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-[#5B6B60] hover:text-[#18261E] rounded-lg focus:outline-none cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden relative z-50 w-full overflow-x-hidden bg-white border-b border-[#E2E8E0] px-4 py-4 space-y-3 shadow-lg">
            {!isAuthPage && currentUser && (
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#18261E] block">
                    {currentUser.name}
                  </span>
                  <span className="text-[11px] text-[#5B6B60] block">
                    {getRoleDisplay(currentUser)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2E7D4E] bg-[#EEF7F0] px-2 py-0.5 rounded-full border border-[#C6E6CD]">
                  <CheckCircle2 className="w-3 h-3" />
                  Active
                </span>
              </div>
            )}

            <div className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = isNavItemActive(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${isActive
                      ? 'bg-[#EEF7F0] text-[#2E7D4E]'
                      : 'text-[#5B6B60] hover:bg-[#FAFBF9] hover:text-[#18261E]'
                      }`}
                  >
                    <Icon className="w-4 h-4 text-[#2E7D4E]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E2E8E0] flex flex-col gap-2">
              {isSignInRoute ? (
                <Link
                  href="/auth/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center py-2.5 bg-[#2E7D4E] hover:bg-[#24663F] text-white rounded-xl text-xs font-semibold"
                >
                  Join ShikshaSetu
                </Link>
              ) : isJoinRoute ? (
                <Link
                  href="/auth/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center py-2.5 border border-[#D4DFD5] rounded-xl text-xs font-semibold text-[#18261E]"
                >
                  Sign In
                </Link>
              ) : currentUser ? (
                <form action={logoutAction}>
                  <button
                    type="submit"
                    onClick={() => {
                      getFirebaseAuth()?.signOut().catch(() => {});
                    }}
                    className="w-full text-center py-2.5 text-xs font-semibold text-[#DC2626] bg-red-50 rounded-xl cursor-pointer"
                  >
                    Sign Out
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 border border-[#E2E8E0] rounded-xl text-xs font-semibold text-[#18261E]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 bg-[#2E7D4E] text-white rounded-xl text-xs font-semibold"
                  >
                    Join ShikshaSetu
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
