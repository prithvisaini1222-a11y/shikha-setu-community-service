# Join ShikshaSetu Page Redesign Report

## Layout Architecture (`src/app/auth/register/page.tsx` + `src/components/auth/RegisterFormClient.tsx`)
Replaced the previous empty centered form with a balanced two-column desktop split layout (`lg:grid-cols-[48fr_52fr]` inside `max-w-6xl`):

- **Left Column (~48% width):**
  - Leaf brand mark + **`Join ShikshaSetu`**
  - Heading: **`Be a Part of Someone's Learning Journey.`**
  - Concise summary + 3 benefit bullets (`Learn and grow together.`, `Teach and share your skills.`, `Support accessible education.`)
  - Fixed-height shared `<EducationPhotoSlideshow />` (`h-52 sm:h-64 lg:h-68`) displaying 6 Indian classroom, board-teaching, science experiment, library reading, mentoring, and community education photographs.
- **Right Column (~52% width):**
  - Heading: **`Create Your Account`** / Subheading: **`Choose how you want to be part of ShikshaSetu.`**
  - Exactly **3 public role cards**: `Student / Learner`, `Volunteer / Teacher`, `Donor / Sponsor`.
  - Dynamic role-specific inputs (`Class 6–10` + consent for Student; `Subjects`, `Skills`, `Classes`, `Experience` for Volunteer; `Donor Type` for Donor).
  - Password visibility toggle, minimum 6-character validation, Terms & Privacy notice, and `"Already have an account? Sign In"` preserving any `?redirect=` destination.

## Mobile & Verification Status
- On viewports `< lg`, columns stack cleanly with the compact `h-52` photo carousel above the registration form and full-width touch-friendly inputs/buttons.
- Live E2E check (`scripts/test-auth-rbac-navbar-e2e.mjs`) confirmed HTTP `200`, split-screen copy, 3 role cards only, zero Institution/Admin options, minimal Join navbar (`Back to Home` + `Sign In`), and all 6 carousel photos serving `HTTP 200`.
