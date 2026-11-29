# Class-Wise Practice Verification Report (Classes 6–10)

All end-to-end tests executed live against Next.js `16.3.5` + PostgreSQL (`PGlite`) via `scripts/test-practice-and-counts-e2e.mjs` (plus `npx tsc --noEmit`).

## Verification Matrix

| Check | Class 6 | Class 7 | Class 8 | Class 9 | Class 10 | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Dedicated `/learner/practice` renders HTTP `200` | Pass | Pass | Pass | Pass | Pass | Passed |
| Syllabus `/learn/[class]` renders HTTP `200` + exact video totals | `550 Videos` | `397 Videos` | `330 Videos` | `433 Videos` | `1671 Videos` | Passed |
| No legacy `Computer & Digital Skills` course | Verified | Verified | Verified | Verified | Verified | Passed |
| Skill subjects (`Kaushal Bodh/Vikas`, `Art`, `PE`) classified | Verified | Verified | Verified | Verified | Verified | Passed |
| Unselected optional electives hidden by default | N/A | N/A | N/A | `IT-9` hidden | `CA-10`/`AI-10` hidden | Passed |
| Pre-submit API excludes `correctAnswer` & `explanation` | Verified | Verified | Verified | Verified | Verified | Passed |
| Mixed/Quick/Chapter/Exam Practice API returns valid set | Verified | Verified | Verified | Verified | Verified | Passed |

## Security, Privacy & Workflow Tests Passed
- **Unauthenticated Access:** `GET /api/practice/questions` returns `401`; `/learner/practice` displays clean Sign In prompt.
- **Cross-Class Isolation:** Class 8 learner requesting `/learn/10` redirects to `/learn/8`; Class 8 learner submitting a Class 10 question ID (`POST /api/practice/submit`) is rejected with HTTP `403`.
- **Session Lifecycle & Mistake Revision:** `START` session -> incorrect attempt (`isCorrect: false`, reveals `correctAnswer`, `explanation`, and `reviseHref`) -> correct attempt -> `COMPLETE` session updates real accuracy (`50%`) -> `REVISE_MISTAKES` returns the missed question.
- **Cross-Student Privacy:** Another Class 8 learner requesting `GET /api/practice/sessions/[sessionId]` owned by a peer student is blocked with HTTP `404`.
- **Ask Setu Context Handoff:** `/learner/ask-doubt?chapterId=...&questionId=...&attempted=...&backUrl=/learner/practice` loads with HTTP `200`.
