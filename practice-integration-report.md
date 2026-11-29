# Practice Integration Report

## Dedicated Route Architecture
Created a clean, distraction-free dedicated Practice Workspace separate from `/dashboard/learner`, `/learn/[class]`, and Chapter Workspaces:
- **Route:** `/learner/practice` (`src/app/learner/practice/page.tsx` + `src/components/learning/PracticePortalClient.tsx`)
- **Backend Service:** `src/lib/practice/practice-service.ts` (`getPracticePortalOverview`, `queryPracticeQuestions`, `evaluatePracticeSubmission`, `resolvePracticeLearner`)
- **API Endpoints:**
  - `GET /api/practice/questions` — Server-scoped question fetcher with pre-submit answer redaction
  - `POST /api/practice/submit` — Numeric, exact/keyword, and AI rubric short-answer evaluator (`PracticeAttempt` persistence)
  - `GET/POST /api/practice/sessions` & `GET /api/practice/sessions/[sessionId]` — Tracked session history & peer-isolated review
  - `POST /api/practice/preferences` — Class 9–10 course variant & optional elective saver
  - `POST /api/practice/generate` — On-demand schema-validated Gemini NCERT practice generator

## Cross-App Navigation & Deep Links
1. **Top Navbar (`src/components/shared/Navbar.tsx`):** Learner `Practice` link points directly to `/learner/practice`.
2. **Collapsible Learner Sidebar (`src/components/learning/LearnerCollapsibleSidebar.tsx`):** `Practice & Quizzes` routes directly to `/learner/practice`.
3. **Class Syllabus (`src/components/learning/ClassSyllabusView.tsx`):** Each chapter card's `Practice Questions` action deep-links cleanly to `/learner/practice?subjectId=...&chapterId=...`.
4. **Chapter Workspace (`src/components/learning/PracticeQuestionsView.tsx`):** Header includes `Open in Full Practice Portal ->` linking directly to `/learner/practice?chapterId=...`.
5. **Dashboard Practice Tab (`src/components/learning/LearnerPracticeView.tsx`):** Includes `Open Full Practice Portal ->` button routing to `/learner/practice`.
6. **Ask Setu Handoff (`PracticePortalClient.tsx` -> `/learner/ask-doubt`):** Every evaluated question provides `"Ask Setu about this question"` passing `chapterId`, `questionId`, `attempted`, and `backUrl=/learner/practice`, plus `"Revise this topic"` linking to `/learn/[class]/[subjectSlug]/[chapterId]`.
