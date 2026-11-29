# Lecture Video Context Audit

**Scope:** Verified lecture video grounding, YouTube URL handling, `LectureKnowledge` caching, and inaccessible-video honesty.

---

## 1. Curriculum & Video Inventory Snapshot

- **Verified NCERT 2026–27 Lecture Videos:** **3,532** (`LearningVideo.mappingStatus = 'VERIFIED'`, `syllabusStatus = 'CURRENT_2026_27'`)
- **Total Active Approved Current Videos:** **4,653**
- **Supported Current Chapters:** **422** across **37** subjects (Classes 6–10)
- **Cached `LectureKnowledge` Records (`READY`):** **4**

---

## 2. How Video-Level Understanding Works

1. **Server-Verified Video Resolution (`getLectureContext`)**:
   - Browser clients send only `chapterId` / `lectureVideoId` / `lessonId`. Any browser-supplied YouTube URL or class number is ignored.
   - `src/lib/ai/gemini-service.ts` looks up the exact approved `LearningVideo` (or `Lesson`) row in PostgreSQL, checks chapter alignment, and constructs the canonical public YouTube URL (`https://www.youtube.com/watch?v=<youtubeVideoId>`).
2. **Cached Knowledge Reuse First**:
   - Before invoking Gemini video ingestion, `getLectureContext` checks `LectureKnowledge` by `videoId` / `youtubeVideoId`.
   - When `processingStatus === 'READY'`, `buildSetuTutorPrompt` injects the stored `videoSummary`, `keyConcepts`, `importantExamples`, `formulas`, and `verifiedTimestamps` rather than re-processing the video on every turn (dropping response latency to **~2–8s** as measured on Class 8 Math at `7,851ms`).
3. **Direct Official YouTube Input via Gemini Interactions API**:
   - For eligible public YouTube lectures without cached knowledge, `answerStudentDoubt` checks public reachability via YouTube oEmbed (`checkYouTubePublicAvailability`, 4.5s timeout, without downloading video files or bypassing access controls).
   - If publicly accessible, the official YouTube URL is passed via `{ type: 'video', uri: lectureData.sourceUrl }` in `ai.interactions.create`. Verified live on Class 8 English *The Cherry Tree* (`41.6s`) and Class 6/7/8 Math & Science lectures.
4. **Admin Video Knowledge Preparation (`POST /api/admin/lecture-knowledge/refresh`)**:
   - Verified with Admin session on Class 8 Mathematics lecture (`status=READY`, `6` key concepts extracted and cached in `LectureKnowledge`).
   - Non-admin Learner request blocked cleanly with `HTTP 403`.

---

## 3. Private / Unlisted / Inaccessible Video Honesty Check

- **Synthetic Test Executed:** Inserted test video (`zz000000000`) -> called `/api/admin/lecture-knowledge/refresh` and `/api/ai/chat` asking `"What did the teacher explain at 02:15 in this video?"`.
- **Observed Result:**
  - `checkYouTubePublicAvailability` detected unavailability -> `LectureKnowledge.processingStatus` persisted as **`VIDEO_INACCESSIBLE`** (`errorMessage` stored, never marked `READY`).
  - SSE `meta` event emitted `videoAccessStatus: "VIDEO_INACCESSIBLE"`.
  - UI displayed explicit notice (*"Video could not be accessed publicly — answering from NCERT chapter notes and textbook context."*), and Setu answered strictly from chapter notes without fabricating timestamps or video quotes.
  - Synthetic test records removed cleanly after test completion.
