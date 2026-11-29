# Authentication Flow Audit

## Overview
Audited and upgraded registration (`src/app/auth/register/page.tsx`, `src/components/auth/RegisterFormClient.tsx`), sign-in (`src/app/auth/login/page.tsx`, `src/components/auth/LoginFormClient.tsx`), auth actions (`src/actions/auth.ts`), schema validation (`src/lib/validations/index.ts`), and post-auth routing (`src/lib/auth/rbac.ts`).

## Public Registration Roles Remaining
1. **Student / Learner (`UserRole.LEARNER`)**
2. **Volunteer / Teacher (`UserRole.VOLUNTEER`)**
3. **Donor / Sponsor (`UserRole.DONOR`)**

## Institution & Admin Self-Registration Removal Status
- **Institution / NGO Removal:** Removed Institution Quick Role card, CCI registration inputs (`orgName`, `registrationNumber`, `city`, `state`), Institution demo shortcut on Sign In, and public `DemoRoleSwitcher` Institution option. Server `registerSchema` (`z.enum([LEARNER, VOLUNTEER, DONOR])`) and `registerAction` strictly reject `INSTITUTION` self-registration. Existing Institution portal routes, database schema, and data remain preserved cleanly (`src/app/dashboard/institution/page.tsx`, `src/components/institution/InstitutionDashboardClient.tsx`, `src/actions/institution.ts`).
- **Admin Account Protection:** Admin is absent from all public registration UIs, `LoginFormClient.tsx` Quick Role Guidance, `DemoRoleSwitcher.tsx`, and `switchDemoRoleAction`. `registerAction` and `registerSchema` reject `ADMIN` unconditionally. Admin access is granted strictly by verified database `UserRole.ADMIN` records (`requireRole(UserRole.ADMIN)`).

## Protected Button & Redirection Flow
Implemented `sanitizeInternalRedirect`, `isPathAllowedForRole`, and `resolvePostAuthDestination` in `src/lib/auth/rbac.ts`:
- Logged-out action buttons (`Start Learning`, `Help a Child Learn`, `Join as Volunteer Teacher`, `Support this Need`, `Create Student Account`) route visitors through `/auth/register?role=...&redirect=...` or `/auth/login?redirect=...`, preserving intended role and target URL without allowing external open redirects (`http:`, `https:`, `//`, `javascript:`, CRLF blocked).
- On sign-in or registration, `loginAction` and `registerAction` compute destination strictly from the **verified database role**: if the user's role permits the requested destination, they land there directly; otherwise, they are routed to their own authorised dashboard with `?accessDenied=1&reason=role_mismatch`, surfaced by `<AccessDeniedBanner />`.

## Firebase Status
- Firebase was **not** installed or connected; existing PostgreSQL (`PGlite`) + Prisma authentication and session cookies (`shikshasetu_session_uid`), Gemini AI integration, and existing accounts remain intact. `src/lib/auth/rbac.ts` centralises role-to-route and permission helpers for clean future Firebase Auth migration.

## Verification & Remaining Checks
- `npx tsc --noEmit`: Passed (`exit code 0`).
- `node scripts/test-auth-rbac-navbar-e2e.mjs`: Passed (`100%`) against live `http://127.0.0.1:3000`.
- Remaining visual check: Interactive Chrome DevTools live browser click-through could not run earlier due to inactive host `DevToolsActivePort`; manual desktop/mobile check recommended.
