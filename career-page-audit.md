# Career Page Visual & Content Audit

## Summary
Upgraded `/career` and added `/career/[id]` (`src/app/career/page.tsx`, `src/app/career/[id]/page.tsx`, `src/components/career/CareerExplorerClient.tsx`, and `src/lib/career/career-data.ts`) to replace small static icon-only cards, overly rigid pathway claims, inert `View Roadmap` buttons, and the hardcoded Class 9–10 banner with an authentic, class-adaptive career exploration and roadmap experience for Classes 6–10.

## Career Categories & Visual Images Added
All 8 career categories now feature unique, cohesive 16:9 warm daylight editorial images stored locally under `public/images/career/` (`176px` desktop header crop, `object-cover`, rounded top corners, `1.02` hover micro-scale with `motion-reduce` support):

| Category ID | Title | Category Label | Local Image File |
| :--- | :--- | :--- | :--- |
| `eng` | **Engineering** | Design & Building Systems | `public/images/career/engineering.jpg` |
| `med` | **Medicine & Healthcare** | Healthcare & Life Sciences | `public/images/career/medicine.jpg` |
| `tech` | **Technology** | Software & Digital Systems | `public/images/career/technology.jpg` |
| `com` | **Commerce & Business** | Finance, Accounting & Management | `public/images/career/commerce.jpg` |
| `law` | **Law & Public Service** | Legal Studies & Civic Justice | `public/images/career/law.jpg` |
| `des` | **Design & Creative Arts** | Visual & Product Design | `public/images/career/design.jpg` |
| `res` | **Pure Sciences & Research** | Discovery, Nature & Laboratories | `public/images/career/research.jpg` |
| `ent` | **Entrepreneurship & Social Ventures** | Innovation & Community Leadership | `public/images/career/entrepreneurship.jpg` |

All 8 images were directly visually inspected (`natural daylight`, authentic Indian environments, zero text overlays, zero watermarks, zero neon tones) and verified to serve `HTTP 200` (`image/jpeg`) via `scripts/test-career-e2e.mjs`.

## Text Simplification & Pathway Corrections
1. **Student-Friendly Language:** Rewrote every summary, skill list, and activity description in short, accessible sentences tailored for Classes 6–10.
2. **Concept Separation:** Each career cleanly separates *School Subjects That May Help*, *Important Skills*, *Possible Class 11–12 Options*, *Study / Degree / Diploma Options*, *Applicable Entrance Examinations* (`Suggested route`, `Required for specific courses`, `University / Programme dependent`, `Optional / Alternative route`), and *Possible Career Specialisations*.
3. **Corrected Misleading Fixed Claims:**
   - **Engineering:** Added 3-year Polytechnic Diploma (available after Class 10) alongside B.E./B.Tech; separated JEE Main (for participating NIT/IIIT/engineering institutes) from JEE Advanced (IIT route) and state/university admissions.
   - **Medicine & Healthcare:** Clarified that **NEET-UG** is required for applicable undergraduate medical programmes such as MBBS, BDS, and AYUSH, while Nursing, Pharmacy, and Allied Health programmes follow their respective university/state rules.
   - **Technology:** Clarified that **JEE is NOT compulsory** for all technology/software careers and highlighted BCA, B.Sc. CS/IT, and Diploma options alongside B.Tech CS.
   - **Commerce & Business:** Highlighted Commerce, Economics, BBA, B.Com, CA/CMA/CS, and multi-stream management flexibility rather than presenting one fixed stream as mandatory.
   - **Law / Design / Pure Sciences / Entrepreneurship:** Clarified stream-neutral entry for Law, UI/UX/Communication Design, and Entrepreneurship, plus CUET-UG and degree alternatives for Pure Sciences.

## Class-Wise Dynamic Adaptation & Interactive Features
- **Authenticated Class Detection:** `src/app/career/page.tsx` reads `getCurrentUser()`. Authenticated Class 6–8 learners see `Class {N} · Career Discovery & Exploration` (focusing on subjects, skills, and hands-on discovery activities without stream/exam pressure), while Class 9–10 learners see `Class {N} · Subject & Pathway Guidance`.
- **Working View Roadmap:** Clicking `View Roadmap` on any card opens an interactive slide-over Roadmap Drawer (`role="dialog"`) specific to that career AND links directly to `/career/[id]` (`src/app/career/[id]/page.tsx`).
- **Discovery & Exploration Tools:** Added Search, School Subject filter, Core Skill filter, exploratory *"Which careers match my interests?"* checklist (no fake percentage suitability scores), `Save Career` persistence (`localStorage`), and side-by-side `Compare Paths` (2–3 careers).

## Official Sources Verified & Linked
Verified live via web search and linked with *"Check current eligibility"* notices (no hardcoded exam dates or admission promises):
- **NTA JEE:** `https://www.nta.gov.in/exams/jee/`
- **NTA NEET:** `https://www.nta.gov.in/exams/neet/`
- **NTA CUET:** `https://www.nta.gov.in/exams/cuet/`
- **CBSE Skill Education:** `https://cbseacademic.nic.in/skill-education.html`

## Verification Results & Remaining Requirements
- **`npx tsc --noEmit`:** Passed (`exit code 0`).
- **`node scripts/test-career-e2e.mjs`:** Passed (`100%`) against live local server (`http://127.0.0.1:3000`): verified all 8 images (`HTTP 200`), Class 8 Discovery mode vs Class 10 Pathway mode rendering, absence of old `Class 9 & 10 Secondary Education` banner for Class 8 learners, and `HTTP 200` on all 8 `/career/[id]` pages.
- **Remaining Verification Requirement:** Interactive Chrome DevTools DOM/screenshot inspection could not run in this environment because Chrome remote debugging (`DevToolsActivePort`) was not active on the host. Recommend doing one quick visual pass in Chrome at `http://localhost:3000/career` on desktop and mobile widths once opened.
