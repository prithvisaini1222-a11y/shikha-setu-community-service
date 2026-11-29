# Class 10 Board Practice & Official PYQ Audit

## Separation of Official PYQs vs. Board-Style Practice
- Authentic CBSE Class 10 Board Previous Year Questions (`2019–2024`, aligned to rationalised NCERT 2026–27 topics) are stored with:
  - `isPyq = true`
  - `verificationStatus = 'OFFICIAL_PYQ'`
  - `examYear` (e.g., `2022`, `2023`, `2024`) and `setNumber` (e.g., `Set 1`, `Set 2`)
- UI renders an amber **`Official CBSE PYQ · {examYear} ({setNumber})`** badge, strictly distinct from **`NCERT Curated`** (green) and **`AI-Generated · NCERT Verified`** (blue).
- **PYQ Mode (`PYQ_MODE`):** Filters strictly `where: { isPyq: true }`, returning only authentic Class 10 Board PYQs (`22` verified across `MATH-10`, `SCI-10`, `SST-10`, `ENG-10`, `HIN-10`, `HIN-10B`, `SKT-10`). `test-practice-and-counts-e2e.mjs` confirmed all `15` sampled PYQ responses have `isPyq === true` and genuine `examYear`.

## CBSE Class 10 Course Variant & Optional Elective Support
Configured via `Learner` model fields (`mathVariant`, `hindiCourseVariant`, `englishCourseVariant`, `sanskritCourseVariant`, `selectedOptionalSubjectsJson`) and `/api/practice/preferences`:
- **Mathematics Variants:** `Standard` (`041`) and `Basic` (`241`). `queryPracticeQuestions` respects `mathVariant` filtering when variants differ while sharing universal core chapter questions.
- **Hindi Track:** Switches seamlessly between `Hindi (Course A)` (`HIN-10`) and `Hindi (Course B)` (`HIN-10B`, Sparsh/Sanchayan), dynamically updating visible subjects on `/learn/10` and `/learner/practice`.
- **English Track:** `Language & Literature` and `Communicative`.
- **Optional Electives:** `CA-10` (`Computer Applications 165`), `IT-10` (`Information Technology 402`), `AI-10` (`Artificial Intelligence 417`) stay hidden unless selected by the learner (verified in E2E suite after saving `CA-10` via `/api/practice/preferences`).
