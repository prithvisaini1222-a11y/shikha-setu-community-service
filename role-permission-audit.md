# Role-Based Access Control (RBAC) Audit

## Server-Side Role Matrix (`src/lib/auth/session.ts` & `src/lib/auth/rbac.ts`)

| Role | Authorised Workspaces & Routes | Strictly Blocked Routes (Server Redirect with `?accessDenied=1`) |
| :--- | :--- | :--- |
| **Student (`LEARNER`)** | `/dashboard/learner`, `/learn`, `/learn/[class]`, `/learner/practice`, `/learner/ask-doubt`, `/career` | `/dashboard/volunteer`, `/dashboard/donor`, `/dashboard/institution`, `/dashboard/admin`, `/teach/sessions`, `/donate` |
| **Volunteer (`VOLUNTEER`)** | `/dashboard/volunteer`, `/teach`, `/teach/sessions`, `/needs` (info), `/impact` | `/dashboard/learner`, `/learner/practice`, `/learner/ask-doubt`, `/dashboard/donor`, `/dashboard/institution`, `/dashboard/admin`, `/donate` |
| **Donor (`DONOR`)** | `/dashboard/donor`, `/needs`, `/donate`, `/impact` | `/dashboard/learner`, `/learner/practice`, `/learner/ask-doubt`, `/dashboard/volunteer`, `/teach/sessions`, `/dashboard/institution`, `/dashboard/admin` |
| **Admin (`ADMIN`)** | `/dashboard/admin` + administrative oversight & verification operations | Public self-registration blocked (`registerAction` & `registerSchema`) |
| **Institution (`INSTITUTION`, preserved)** | `/dashboard/institution`, `/teach/sessions` (scoped to `institutionId`) | Public self-registration & public navbar links removed |

## Server Component & Action Hardening Fixes Applied
1. **`src/app/dashboard/volunteer/page.tsx`:** Removed unsafe fallback `prisma.volunteer.findFirst()` without `userId` filter so a Volunteer user never sees another volunteer's record.
2. **`src/app/dashboard/institution/page.tsx`:** Removed unsafe fallback `prisma.institution.findFirst()` without `userId` filter.
3. **`src/app/teach/sessions/page.tsx`:** Added `requireRole([UserRole.VOLUNTEER, UserRole.INSTITUTION, UserRole.ADMIN], 'Teaching Sessions')` and filtered sessions by `volunteerId` / `institutionId`.
4. **`src/app/learner/practice/page.tsx` & `src/app/learner/ask-doubt/page.tsx`:** Enforced `UserRole.LEARNER` / `UserRole.ADMIN` check on authenticated users, redirecting non-learner roles to their own workspace with `?accessDenied=1`.
5. **Server Actions:**
   - `createDonationAction` (`src/actions/donation.ts`): enforces `UserRole.DONOR` or `UserRole.ADMIN`.
   - `submitTeachForADayAction` (`src/actions/volunteer.ts`): enforces `UserRole.VOLUNTEER` or `UserRole.ADMIN`.
   - `createNeedAction`, `approveVolunteerRequestAction`, `rejectVolunteerRequestAction`, `verifySessionAndIssueCertificateAction` (`src/actions/institution.ts`): enforce `UserRole.INSTITUTION` or `UserRole.ADMIN`.
   - `refreshTopicVideosAction` (`src/actions/adminContent.ts`) & `/api/admin/lecture-knowledge/refresh`: `ADMIN` verified.

## Live E2E Verification (`scripts/test-auth-rbac-navbar-e2e.mjs`)
- Student blocked from `/dashboard/volunteer`, `/dashboard/donor`, `/dashboard/institution`, `/dashboard/admin`, `/teach/sessions` -> redirected to `/dashboard/learner`.
- Volunteer blocked from `/dashboard/learner`, `/learner/practice`, `/learner/ask-doubt`, `/dashboard/donor`, `/dashboard/admin` -> redirected to `/dashboard/volunteer`.
- Donor blocked from `/dashboard/learner`, `/learner/practice`, `/dashboard/volunteer`, `/dashboard/admin`, `/teach/sessions` -> redirected to `/dashboard/donor`.
- Admin verified cleanly on `/dashboard/admin`.
