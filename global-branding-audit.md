# Global Branding, Iconography & Copy Audit

## Iconography & Emoji Cleanup
Scanned all `.ts` and `.tsx` files across `src/` for Unicode pictographic emojis, `Bot` icons, and inconsistent role widgets:
- **Removed Remaining Raw UI Emojis:**
  - `src/components/institution/InstitutionDashboardClient.tsx`: removed flame emoji (`🔥`) on learner streak metric.
  - `src/components/learning/LearnerProfileView.tsx`: removed trailing flame emoji (`🔥`) beside the Lucide `<Flame />` icon.
  - `src/components/learning/ChapterWorkspaceView.tsx`: replaced `⚛`, `🌍`, `📚` in `getSubjectGlyph` with consistent clean subject identifiers (`Sci`, `SST`, `NCERT`).
- **Emoji Verification Scan:** Post-edit script confirmed `0` UI emoji hits across `src/` (only copyright symbol `©` in `Footer.tsx` and arrow comments in `CommunityEditorialVisual.tsx`).
- **Consistent Icon Family:** Auth pages, Navbar, AccessDeniedBanner, and dashboards consistently use Lucide React icons with ShikshaSetu's leaf brand mark (`#2E7D4E` / `#4F9D69` leaf green on `#F8F7F2` warm white surfaces).

## Copy, Role Naming & Metadata Cleanup
- Standardised public role naming across registration, login, navbar, and demo helpers: **Student / Learner**, **Volunteer / Teacher**, **Donor / Sponsor**.
- Updated `src/app/layout.tsx` metadata (`ShikshaSetu — Learn. Teach. Support.`) and `src/components/shared/Footer.tsx` capitalisation (`Verified Non-Profit`).
- Updated `src/app/page.tsx` hero tagline to `Student • Volunteer • Donor` and removed `Admin`/`Institution` from `src/components/shared/DemoRoleSwitcher.tsx`.
- Removed `Institution` and `Admin` promotional/demo options from public registration and sign-in screens while preserving all existing Institution portal code and records.

## Known Remaining Check
- Host Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable during this run, so a final manual responsive inspection in Chrome across mobile (`390px`) and desktop (`1280px+`) viewports is recommended alongside the automated `npx tsc --noEmit` (`exit 0`) and live E2E HTTP/RBAC verification (`100%` passed).
