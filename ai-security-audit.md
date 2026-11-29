# Setu AI Security & Reliability Audit

**Scope:** Authentication, authorization, credential isolation, rate limiting, input/upload validation, prompt PII minimization, and error handling.

---

## 1. Credential & Client Exposure Controls

- **Server-Only Execution:** All `@google/genai` calls execute strictly inside Node.js Next.js Route Handlers (`src/app/api/ai/chat/route.ts`, `src/app/api/admin/lecture-knowledge/refresh/route.ts`) and Server Actions (`src/actions/ai.ts`).
- **Environment Variable Hygiene:**
  - `.env.local` is ignored in `.gitignore` (`git status --short .env.local` confirms untracked).
  - `.env.example` contains only blank placeholders (`GEMINI_API_KEY=`, `GEMINI_MODEL=`).
  - Zero `NEXT_PUBLIC_*` Gemini variables exist.
  - All SSR HTML responses across `/learner/ask-doubt`, `/dashboard/learner`, `/learn/...`, and `/api/...` verified `leaksKey=false`.
- **Missing API Key Handling:** `getGeminiConfig()` rejects blank/placeholder keys and triggers `HTTP 503` (`AI_NOT_CONFIGURED`) with explicit admin setup instructions — never synthetic fake tutor answers.
- **Invalid API Key Verification:** Tested invalid key (`AIzaInvalid...`) against `@google/genai` Interactions API; classified into `INVALID_API_KEY` without echoing secret or stack trace.

---

## 2. Authentication, Ownership & Prompt Privacy

| Security Control | Test / Verification | Result |
| :--- | :--- | :--- |
| Unauthenticated `POST /api/ai/chat` | HTTP request without session cookie | **PASS (`HTTP 401`)** |
| Unauthenticated `GET /api/ai/conversations` | HTTP request without session cookie | **PASS (`HTTP 401`)** |
| Unauthenticated `/learner/ask-doubt` | Server renders calm Sign In gate | **PASS (`HTTP 200` gate, zero DB/AI data leaked)** |
| Non-admin `POST /api/admin/lecture-knowledge/refresh` | Learner (`Aarav`) attempted refresh | **PASS (`HTTP 403`)** |
| Server-enforced student class | Client spoofed `studentClass: 10` on Class 8 learner | **PASS (enforced `classNumber = 8`)** |
| Cross-student conversation read/delete | `Diya` requested/deleted `Aarav`'s `conversationId` | **PASS (`HTTP 404` on both `GET` and `DELETE`)** |
| Legacy cross-learner fallback removed in `src/actions/ai.ts` | Removed `prisma.learner.findFirst()` fallback on private AI chats | **PASS** |
| Student PII exclusion in prompts | System prompts include only anonymized `studentRollAlias`, class level, and syllabus context (never name, email, or institution PII) | **PASS** |
| `store: false` on Gemini Interactions requests | Prevents third-party server-side retention in Interactions store | **PASS** |

---

## 3. Input Validation, Attachment Safety & Cost Throttling

- **Empty Message Check:** `POST /api/ai/chat` with `"   "` -> **`HTTP 400 EMPTY_MESSAGE`** (`PASS`).
- **Over-Length Input Check:** Message of `2,100` chars (`MAX_STUDENT_MESSAGE_LENGTH = 2000`) -> **`HTTP 400 MESSAGE_TOO_LONG`** (`PASS`).
- **Image Attachment Validation (`src/lib/ai/rate-limit.ts`):** Restricted to `image/png`, `image/jpeg`, `image/webp` `<= 4 MB` with binary magic-byte header verification. Spoofed non-PNG base64 payload with `mimeType: image/png` rejected cleanly with **`HTTP 400 INVALID_ATTACHMENT`** (`PASS`).
- **Per-User Rate Limiting:** `RATE_LIMIT_PER_MINUTE = 12` & `RATE_LIMIT_PER_DAY = 120` backed by `AIUsageLog`. Rapid burst of 14 requests on isolated test account (`pooja.pending`) triggered **`HTTP 429 RATE_LIMITED`** (`PASS`).
- **AI Usage & Cost Logging:** `AIUsageLog` tracks `userId`, `learnerId`, `conversationId`, `endpoint`, `model`, `promptTokens`, `outputTokens`, `totalTokens`, `usedVideoInput`, `latencyMs`, `status`, and `errorCode` (`53` logged test/verification entries inspected).

---

## 4. Security Advisory Note

The API key configured in local `.env.local` for verification was provided in prior conversation context; treat it as exposed and rotate it in Google AI Studio when promoting to production.
