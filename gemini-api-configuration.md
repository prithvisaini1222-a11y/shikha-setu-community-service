# Gemini API Configuration Report

**Project:** ShikshaSetu (Classes 6–10 CBSE / NCERT 2026–27)  
**SDK Integrated:** `@google/genai` (`^3.6.1`)  
**API Endpoint:** Google Gemini Interactions API (`ai.interactions.create`, `apiVersion: 'v1beta'`) with `ai.models.generateContentStream` SDK fallback

---

## 1. Connection & Configuration Summary

| Setting / Check | Status | Details |
| :--- | :--- | :--- |
| Gemini Connection Status | **Connected & Verified** | Live Interactions API SSE streaming and structured video extraction succeeded against server environment |
| Configured Model (`GEMINI_MODEL`) | **`gemini-3.1-flash-lite`** | Verified responsive (2–5s text/cached turns; live YouTube video ingestion verified). Configurable via `GEMINI_MODEL` |
| API Key Configuration Status | **Configured (Server-Only)** | Set inside gitignored `.env.local` (`GEMINI_API_KEY`); zero exposure in client code, `NEXT_PUBLIC_*`, HTML, or logs |
| Example Template (`.env.example`) | **Updated (Blank Placeholders)** | `GEMINI_API_KEY=` and `GEMINI_MODEL=` added without credentials |
| Runtime Execution Environment | **Server-Side Node.js** | Executed exclusively inside Next.js Route Handlers (`export const runtime = 'nodejs'`) and Server Actions |

---

## 2. Model Compatibility Findings (Live Project Probes)

Testing `@google/genai` directly against the project API key revealed exact model availability:
- `gemini-2.5-flash` and `gemini-2.5-pro`: Returned `HTTP 404` (*"no longer available to new users"*).
- `gemini-3.8-flash`: Aborted past 15s probe window.
- **`gemini-3.1-flash-lite`**: Responded in ~2.0s for text (`models.generateContent`), streamed SSE tokens cleanly via `interactions.create({ stream: true })` with `apiVersion: 'v1beta'`, and successfully analyzed public YouTube lecture URLs via `{ type: 'video', uri }`.

> **SDK Discovery Note:** `@google/genai` `interactions.create` with `{ type: 'text' }` and `{ type: 'video' }` requires `apiVersion: 'v1beta'` on `new GoogleGenAI({ apiKey, apiVersion: 'v1beta' })`; default `v1` rejects `input[0].type = 'text'` with `HTTP 400`.

---

## 3. Core Service Architecture (`src/lib/ai/`)

- `src/lib/ai/gemini-service.ts`:
  - `getGeminiConfig()` / `isGeminiConfigured()`
  - `getChapterContext(chapterId)`
  - `getLectureContext({ lectureVideoId, youtubeVideoId, lessonId, chapterId })`
  - `prepareOrRefreshLectureKnowledge({ videoId, userId, forceRefresh })`
  - `answerStudentDoubt({ user, clientContext, userMessage, imageAttachment, onMeta, onChunk, abortSignal })`
  - `saveConversation(...)`, `getConversationHistory(...)`, `deleteOwnedConversation(...)`
- `src/lib/ai/grounding.ts`: Class 6–10 NCERT 2026–27 pedagogy prompts across English, Hindi (Devanagari), and Hinglish, plus transparent video unavailability instructions.
- `src/lib/ai/rate-limit.ts`: Per-user burst (`12/min`) and daily (`120/day`) throttling + `2000`-char limit + PNG/JPEG/WEBP magic-byte verification.
- `src/lib/ai/provider.ts`: Delegates configuration checks cleanly to `gemini-service.ts` (removed legacy REST `fetch` and `gemini-1.5-flash`).

---

## 4. Remaining Configuration Requirements

1. Rotate the Gemini API key in Google AI Studio before production deployment since the development test credential was shared in chat context; update `.env.local` on the deployment host with the newly rotated server secret.
2. When `GEMINI_API_KEY` is blank or unset, `getGeminiConfig()` returns `null` and `/api/ai/chat` returns `HTTP 503` (`AI_NOT_CONFIGURED`) with a clear admin configuration notice rather than synthetic replies.
