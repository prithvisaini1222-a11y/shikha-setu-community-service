# Sign In & Shared Carousel Animation Audit

## Shared Carousel Implementation (`src/components/auth/EducationPhotoSlideshow.tsx`)
Both `/auth/login` (`LoginFormClient.tsx`) and `/auth/register` (`RegisterFormClient.tsx`) now share one single reusable carousel component (`<EducationPhotoSlideshow />`):

### Slides Used (6 Verified Photos in `public/images/`)
1. `/images/education.jpg` — Classroom learning with teacher & students
2. `/images/hero.jpg` — Volunteer mentoring students
3. `/images/teaching.jpg` — Teacher explaining geometry on a whiteboard
4. `/images/stem-science.jpg` — Hands-on science laboratory experiment
5. `/images/library-reading.jpg` — Library reading session
6. `/images/community.jpg` — Community outdoor mentoring circle

### Transition & Preload Mechanics
- **Preloading:** Preloads all 6 photographs via `new window.Image()` on mount to prevent white flashes or blank frames.
- **Smooth Crossfade & Micro-Scale:** All slides stay mounted cleanly (`position: absolute; inset: 0`) layered via `z-index` and transition `opacity` (`800ms cubic-bezier(0.4, 0, 0.2, 1)`) + subtle scale (`scale(1.03)` -> `scale(1)` over `900ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Controls & Accessibility:** Automatic `4000ms` rotation pauses cleanly on hover/focus (`onMouseEnter`/`onFocus`) and resumes on leave/blur; clickable slide indicators allow manual selection; respects `prefers-reduced-motion` (`transition: 'none'`). Fixed height container prevents any layout shift.

## Sign In Page Updates (`src/app/auth/login/page.tsx` + `src/components/auth/LoginFormClient.tsx`)
- Preserved split-screen layout with `"Learn. Teach. Give. Make an Impact."`, shared carousel, Email/Password fields, Forgot Password, and Create Account link (carrying `redirect` / `role` params).
- Removed **Institution** and **Admin** from Quick Role Guidance; retained only **Student / Learner**, **Volunteer / Teacher**, and **Donor / Sponsor** with an explicit note that verified database role governs access.
- All 6 carousel image routes verified returning `HTTP 200` in `scripts/test-auth-rbac-navbar-e2e.mjs`.
