# Global Navbar Role & Page Mapping (`src/components/shared/Navbar.tsx`)

Every navigation item maps strictly to functional routes or query-synchronised dashboard tabs (`?tab=` / `?section=`) across `VolunteerDashboardClient`, `DonorDashboardClient`, `AdminDashboardClient`, and `LearnerDashboardClient`.

## Page-Aware & Role-Aware Configurations

| Context / Role | Desktop & Mobile Navbar Items | Hidden / Removed Elements |
| :--- | :--- | :--- |
| **Public Visitor (Logged Out)** | Logo (`/`), `About` (`/about`), `How It Works` (`/#how-it-works`), `Impact` (`/impact`), `Contact` (`/contact`), `Sign In`, `Join ShikshaSetu` | `Learn`, `Teach`, `Needs`, `Ask Setu`, protected dashboards |
| **Sign In / Password Pages** (`/auth/login`, `/auth/forgot-password`, `/auth/reset-password`) | Logo (`/`), `About`, `How It Works`, `Impact`, `Contact`, **`Join ShikshaSetu`** | Duplicate `Sign In` button, protected portal links, `Ask Setu` |
| **Join ShikshaSetu Page** (`/auth/register`) | Logo (`/`), `About`, `How It Works`, `Impact`, `Contact`, **`Sign In`** | Duplicate `Join ShikshaSetu` button, protected portal links, `Ask Setu` |
| **Student (`LEARNER`)** | `Dashboard`, `Class Syllabus` (`/learn/{classLevel}`), `My Learning`, `Practice`, `Ask Setu`, `Profile` (+ quick `Ask Setu` CTA) | Volunteer, Donor, Institution & Admin menus |
| **Volunteer (`VOLUNTEER`)** | `Dashboard`, `Opportunities`, `My Applications`, `Teaching Sessions` (`/teach/sessions`), `Resources`, `Impact`, `Profile` | Student `Ask Setu` button, Donor, Institution & Admin menus |
| **Donor (`DONOR`)** | `Dashboard`, `Explore Needs` (`/needs`), `My Donations`, `Donation History`, `Impact`, `Profile` | Student `Ask Setu` button, Volunteer, Institution & Admin menus |
| **Admin (`ADMIN`)** | `Dashboard`, `Users`, `Students`, `Volunteers`, `Donors`, `Institutions`, `Content`, `Verification`, `Reports`, `Settings` | Separated strictly for verified Admin accounts |
| **Institution (`INSTITUTION`, preserved)** | `Dashboard`, `Sessions`, `Impact` | Hidden from all public navigation |

## Layout & Mobile Behaviour
- Consistent `76px` (`h-[76px]`) warm-white sticky header with subtle `#E2E8E0` bottom border across Homepage, Sign In, Join ShikshaSetu, and Portal views; auth page wrappers adjusted to `min-h-[calc(100vh-76px)]`.
- Mobile drawer automatically closes on route change and on tapping any navigation link (`onClick={() => setMobileMenuOpen(false)}`), stays layered cleanly (`z-50`), and avoids horizontal overflow.
