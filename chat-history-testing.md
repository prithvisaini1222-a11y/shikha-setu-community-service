# Chat History & Persistence Testing Report

**Database Models Verified (`prisma/schema.prisma` + PGlite):**
- `AIConversation` (`userId`, `learnerId`, `classNumber`, `subjectId`, `subjectName`, `chapterId`, `chapterNumber`, `chapterTitle`, `topicTitle`, `lectureVideoId`, `lectureTitle`, `contextMode`, `language`, `title`, `lastMessagePreview`, `updatedAt`)
- `AIMessage` (`id`, `conversationId`, `role`, `content`, `contextMode`, `language`, `modelUsed`, `groundingStatus`, `hasAttachment`, `attachmentName`, `sourceReferencesJson`, `createdAt`)
- `SourceReference` (`id`, `messageId`, `type`, `title`, `detail`, `url`, `createdAt`)
- `LectureKnowledge` & `AIUsageLog`

---

## 1. Live Persistence & History Test Results

| Test Case | Endpoint / Verification | Result | Observed Evidence |
| :--- | :--- | :--- | :--- |
| Multi-turn ordered storage | `POST /api/ai/chat` + `GET /api/ai/conversations/[id]` | **PASS** | 6 chronological messages restored across English, Hindi, and Hinglish follow-ups in one `conversationId` |
| Same-conversation language switch | `English -> Hindi -> Hinglish` | **PASS** | Preserved exact `conversationId` (`convId match=true`) and prior context |
| Context preservation on `/learner/ask-doubt` | `GET /learner/ask-doubt?chapterId=...&videoId=...&mode=CURRENT_LECTURE` | **PASS** | `HTTP 200`; preserved Class 8, Mathematics, Chapter & Lecture context and history |
| Server-side Class enforcement | Client sent `studentClass: 10` for Aarav (`classLevel = 8`) | **PASS** | Stored `classNumber = 8` on `AIConversation` |
| Non-learner / Global doubt persistence | Dropped stale `AIConversation_learnerId_fkey` & `AIConversation_chapterId_fkey` in PGlite | **PASS** | Admin, Volunteer, and `'global-doubt'` chats now create & persist cleanly |
| SourceReference normalization | DB count after E2E runs | **PASS** | **52 `SourceReference` rows**, **31 `AIConversation`s**, **67 `AIMessage`s** stored cleanly |
| Cross-student read isolation | Diya (`diya.learner`) requested Aarav's `conversationId` | **PASS** | `HTTP 404` (`NOT_FOUND`) |
| Cross-student delete isolation | Diya issued `DELETE /api/ai/conversations/[id]` on Aarav's ID | **PASS** | `HTTP 404` (`NOT_FOUND`) |
| Owner delete confirmation & deletion | Aarav issued `DELETE /api/ai/conversations/[id]` | **PASS** | `HTTP 200` deleted owned conversation cleanly |

---

## 2. Database Schema Issue Found & Fixed During Testing

- **Issue:** PGlite previously retained legacy PostgreSQL foreign keys (`AIConversation_learnerId_fkey`, `AIConversation_chapterId_fkey`) not present in `prisma/schema.prisma`, causing `pglite-server` `UnexpectedMessage` crashes when Admin/non-learner accounts or `'global-doubt'` sessions created conversations.
- **Resolution:** Added idempotent `DROP CONSTRAINT IF EXISTS` statements inside `scripts/migrate-ai-tutor-schema.mjs`, applied to `./prisma/pgdata`, and re-verified full pass across Learner (`Aarav`, `Diya`), Volunteer (`Pooja`), and Admin (`Dr. Anita Roy`) accounts.
