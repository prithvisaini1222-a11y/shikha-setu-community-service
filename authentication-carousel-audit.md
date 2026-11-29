# Authentication Carousel & Copy Audit (`authentication-carousel-audit.md`)

## 1. Root Cause & Autoplay Fixes (`src/components/auth/EducationPhotoSlideshow.tsx`)
Audited the carousel lifecycle and resolved the following bugs:
- **Sticky Focus Pause Bug Removed:** The previous wrapper used `onFocus={() => setIsPaused(true)}`, which permanently stopped autoplay whenever a user clicked a slide indicator button inside the carousel until focus moved elsewhere. Replaced with hover-only pause (`isHoveredRef` on mouse enter/leave) plus manual indicator selection resetting the `4000ms` interval (`startTimer()`), so manual clicks never freeze automatic progression.
- **Strict-Mode-Safe Timer Lifecycle:** Stored the interval inside `timerRef`, always invoking `clearTimer()` before scheduling and on unmount/visibility change so React Strict Mode double-mounts cannot spawn duplicate timers.
- **Preloading & Graceful Fallback:** Preloads all slide images via `new window.Image()` (`onload` / `onerror`) before starting autoplay (with a `1200ms` safety timeout so slow responses never stall playback) and renders an accessible fallback card if any image fails to load.
- **Tab Visibility Recovery:** Added `visibilitychange` listener to pause when hidden and restart autoplay cleanly when the tab becomes active again.
- **Smooth Transitions:** All slides stay mounted at fixed container dimensions (`opacity 800ms cubic-bezier(0.4, 0, 0.2, 1)` + `scale(1.02)` -> `scale(1)`), layered cleanly via `z-index` and respecting `prefers-reduced-motion`.

## 2. Independent Image Collections (`src/lib/auth/auth-carousel-images.ts`)

### Sign In Image Collection (`signinImages` — 5 unique images)
1. `/images/education.jpg` — Classroom study and focus
2. `/images/auth/signin-exam-prep.jpg` — Student reading a textbook and preparing revision notes in a library
3. `/images/hero.jpg` — Educator helping students individually at a study desk
4. `/images/stem-science.jpg` — Students collaborating on a hands-on science experiment
5. `/images/auth/signin-math-learning.jpg` — Students practicing mathematics with compass and geometry scale

### Join ShikshaSetu Image Collection (`joinImages` — 5 completely separate images)
1. `/images/teaching.jpg` — Volunteer teaching children on a whiteboard
2. `/images/library-reading.jpg` — Mentor guiding a group of students reading in a library
3. `/images/creative-craft.jpg` — Children participating in a creative classroom art/craft activity
4. `/images/donation.jpg` — Sharing notebooks, textbooks, and study kits with a student
5. `/images/community.jpg` — Outdoor community reading and mentoring circle

### Duplicate Image Verification
- Cross-checked programmatically in `scripts/test-auth-rbac-navbar-e2e.mjs`:
  - `signinImages ∩ joinImages` = **0 overlapping assets**.
  - Verified `/auth/login` references only `signinImages` (0 `joinImages`) and `/auth/register` references only `joinImages` (0 `signinImages`).
  - Verified all `10/10` image files return `HTTP 200`.

## 3. Text Removed & Simplified

### Sign In (`src/components/auth/LoginFormClient.tsx`)
- **Left Panel:** Kept only ShikshaSetu logo, heading **`Welcome Back`**, short line **`Continue your learning journey with ShikshaSetu.`**, and the Sign In carousel. Removed the promo `"Verified Learning Community"` badge pill, `"Learn • Teach • Support"` tagline, `"Learn. Teach. Give. Make an Impact."` marketing paragraph, and bottom 3-badge strip.
- **Right Panel:** Kept **`Sign In`**, `Email Address`, `Password`, `Forgot Password?`, `Sign In` button, compact **Quick Role Guidance** (`Student`, `Volunteer`, `Donor`), and `Create Account` link. Removed repeated explanatory paragraphs.

### Join ShikshaSetu (`src/components/auth/RegisterFormClient.tsx`)
- **Left Panel:** Kept ShikshaSetu logo, heading **`Be Part of Something Meaningful.`**, short description **`Learn, teach and support education through one connected community.`**, 3 concise bullets (`Learn and grow.`, `Teach and share.`, `Support education.`), and the Join carousel. Removed duplicate tagline and bottom trust strip.
- **Right Panel:** Kept **`Create Your Account`**, **`Choose how you want to join ShikshaSetu.`**, 3 role cards (`Student / Learner`, `Volunteer / Teacher`, `Donor / Sponsor`), role-specific fields, minimum 6-character password rule, Student consent checkbox, Terms & Privacy notice, and `Sign In` link. Removed extra helper blurbs beneath cards and fields.

## 4. Verification & Responsive Testing Status
- **`npx tsc --noEmit`:** Passed (`exit code 0`).
- **`node scripts/test-auth-rbac-navbar-e2e.mjs`:** Passed (`100%`) against live `http://127.0.0.1:3000`: verified Sign In & Join HTML, copy cleanup, zero duplicate assets across both collections, all `10/10` photos serving `HTTP 200`, Student/Volunteer/Donor/Admin RBAC protections, and protected CTA redirects.
- **Live Browser Autoplay Observation Note:** Interactive Chrome DevTools execution could not attach to a browser window in this run (`DevToolsActivePort` unavailable on host), so the `4s -> 4s` visual transition cadence, browser refresh loop, and visual mobile `390px` layout pass remain to be visually observed directly in Chrome.
