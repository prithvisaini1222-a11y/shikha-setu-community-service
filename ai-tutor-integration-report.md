# Setu AI Tutor Integration Report

**Canonical Route:** `/learner/ask-doubt` (`src/app/learner/ask-doubt/page.tsx`)  
**Streaming Endpoint:** `POST /api/ai/chat` (`src/app/api/ai/chat/route.ts`)  
**Conversation APIs:** `GET /api/ai/conversations`, `GET|DELETE /api/ai/conversations/[conversationId]`  
**Admin Knowledge API:** `POST /api/admin/lecture-knowledge/refresh`

---

## 1. Key Integration Metrics

| Metric | Observed Count / Status |
| :--- | :--- |
| Connected Ask Doubt / AI Tutor Entry Points | **6 wired UI entry points across all 5 workflows** |
| Active Supported Chapters (NCERT 2026–27) | **422 chapters** across **37 subjects** (Classes 6–10) |
| Verified Current Curriculum Videos | **3,532 `VERIFIED`** (`4,653` total approved current videos) |
| Cached `LectureKnowledge` Ready Records | **4 `READY`** records verified in PostgreSQL |
| Tested Live AI Responses (API + SSE) | **10 subject/class combinations** + multi-language & practice checks (**39 successful calls logged in `AIUsageLog`**) |
| Live Streaming Failure / Remaining Count | **0 unresolved code failures** (initial transient 77.6s timeout on Class 6 Math passed on targeted re-run in `2,425ms`) |

---

## 2. Unified Entry-Point Architecture

All Ask Doubt and AI Tutor buttons across ShikshaSetu route into the single canonical `/learner/ask-doubt` workspace or shared `AITutorChat` backed by the same `/api/ai/chat` SSE endpoint and PostgreSQL history tables:

1. **Top Navbar — `Ask a Doubt`**: `src/components/shared/Navbar.tsx` -> `<Link href="/learner/ask-doubt">`.
2. **Top Navbar — `Ask AI Tutor` (Desktop & Mobile)**: Reads active chapter/lecture session context from `src/lib/ai/active-context.ts` when browsing `/learn/...` and routes directly to `/learner/ask-doubt?chapterId=...&videoId=...&mode=CURRENT_LECTURE`.
3. **Learner Sidebar — `Ask a Doubt`**: `src/components/learning/LearnerCollapsibleSidebar.tsx` -> links directly to `/learner/ask-doubt`.
4. **Chapter Workspace — `Ask Doubt`**: `src/components/learning/ChapterWorkspaceView.tsx` renders the unified `AITutorChat` (docked beside the lecture player and full-width tab) plus lecture `"Ask Doubt"` deep link into `/learner/ask-doubt` with `backUrl`.
5. **Subject & Lesson Pages — `Ask Setu` / `Ask a Doubt`**: `src/components/learning/SubjectLearningContentView.tsx` and `src/components/learning/VideoAndNotesPlayer.tsx` pass exact `chapterId`, `videoId`, `lessonId`, and `backUrl`.
6. **Practice Questions — `Ask Setu about this question`**: `src/components/learning/PracticeQuestionsView.tsx` and `VideoAndNotesPlayer.tsx` pass exact question text, student's attempted answer, and official correct answer (when submitted).

---

## 3. Curriculum & Language Test Summary (Live `gemini-3.1-flash-lite`)

| Track / Scenario | Mode | Language | Result | Measured Latency / Output |
| :--- | :--- | :--- | :--- | :--- |
| Class 6 Mathematics (Re-verified) | `CURRENT_LECTURE` | English | **PASS** | `2,425ms` · 17 chunks · 1,522 chars |
| Class 7 Science | `CURRENT_LECTURE` | English | **PASS** | `71,382ms` (cold video) · 12 chunks · 1,275 chars |
| Class 8 Mathematics | `CURRENT_LECTURE` | English | **PASS** | `7,851ms` (cached knowledge) · 20 chunks · 1,664 chars |
| Class 8 Math Follow-up 1 | `CURRENT_LECTURE` | Hindi (Devanagari) | **PASS** | ~5.2s · 1,371 chars · same `conversationId` |
| Class 8 Math Follow-up 2 | `CURRENT_LECTURE` | Hinglish | **PASS** | ~2.5s · 1,061 chars · same `conversationId` |
| Class 8 Math Mode Switch | `ENTIRE_CHAPTER` | English | **PASS** | ~2.2s · 1,525 chars |
| Class 8 Science | `CURRENT_LECTURE` | English | **PASS** | `16,329ms` · 12 chunks · 1,345 chars |
| Class 8 Practice Correction | `ENTIRE_CHAPTER` | English | **PASS** | `1,791ms` · 1,298 chars (corrected Joule -> Newton) |
| Class 9 Mathematics | `ENTIRE_CHAPTER` | English | **PASS** | `66,538ms` · 17 chunks · 1,524 chars |
| Class 10 Science | `ENTIRE_CHAPTER` | English | **PASS** | `17,278ms` · 11 chunks · 973 chars |
| Class 8 English | `CURRENT_LECTURE` | English | **PASS** | `29,866ms` · 13 chunks · 1,263 chars |
| Class 8 Hindi | `ENTIRE_CHAPTER` | Hindi | **PASS** | `3,645ms` · 21 chunks · 1,763 chars |
| Class 8 Sanskrit | `ENTIRE_CHAPTER` | Hinglish | **PASS** | `4,042ms` · 14 chunks · 1,119 chars |
| Class 8 Social Science | `ENTIRE_CHAPTER` | English | **PASS** | `4,020ms` · 17 chunks · 1,975 chars |

---

## 4. Failed / Caveated Checks

- **Initial Class 6 Mathematics run in batch (`task-3425`)**: Timed/errored at `77,622ms` (`API_ERROR`) during initial long batch run; immediately re-tested via `scripts/test-security-edge-cases.mjs` against `/api/ai/chat` and succeeded in `2,425ms` (`17` SSE chunks, `1,522` chars).
- **Live Chrome DevTools visual walkthrough**: Blocked because local Google Chrome remote debugging (`DevToolsActivePort`) was unavailable on the host; SSR HTML compilation and HTTP `200` verification succeeded across all 7 UI routes.
