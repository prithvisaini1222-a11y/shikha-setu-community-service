# ShikshaSetu — AI Provider & API Configuration Guide
**Document Version:** 1.0.0  
**Supported AI Providers:** Google Gemini REST API & OpenAI REST API  
**Environment Security:** 100% Server-Side Only Execution (Zero Client-Side Token Exposure)  

---

## 1. Provider Architecture

ShikshaSetu employs a **provider-independent AI adapter** (`src/lib/ai/provider.ts`) that decouples the application from any single AI vendor. The service communicates directly with vendor REST APIs using Node's native `fetch`, eliminating fragile heavy SDK dependencies.

---

## 2. Environment Variables Configuration

To enable live generative AI responses, configure the following keys in your `.env` file:

```env
# ============================================================
# SHIKSHASETU AI TUTOR CONFIGURATION
# ============================================================

# Option 1: Google Gemini (Recommended Default)
AI_PROVIDER=gemini
AI_API_KEY=your_google_gemini_api_key_here
AI_MODEL=gemini-1.5-flash

# Option 2: OpenAI Alternative
# AI_PROVIDER=openai
# AI_API_KEY=your_openai_api_key_here
# AI_MODEL=gpt-4o-mini
```

### Supported Variable Aliases:
- `GEMINI_API_KEY` (if set, automatically resolves `AI_PROVIDER=gemini`)
- `OPENAI_API_KEY` (if set, automatically resolves `AI_PROVIDER=openai`)

---

## 3. Supported Models

| Provider | Recommended Model | Alternative Models | Use Case |
| :--- | :--- | :--- | :--- |
| **Google Gemini** | `gemini-1.5-flash` | `gemini-2.0-flash`, `gemini-1.5-pro` | High-speed, cost-effective, exceptional STEM reasoning and multilingual Indian language support. |
| **OpenAI** | `gpt-4o-mini` | `gpt-4o`, `gpt-3.5-turbo` | Fast and accurate structured JSON output. |

---

## 4. API Request & Generation Parameters

To ensure deterministic, syllabus-accurate educational responses:
- `temperature`: `0.2` (Low temperature prevents hallucinations and maintains strict textbook fidelity)
- `topP`: `0.95`
- `maxOutputTokens`: `2048`

---

## 5. Security & Key Protection Guarantee

1. **Zero Client Leakage:**
   `AI_API_KEY` is strictly accessed within server modules (`src/lib/ai/provider.ts` and `src/actions/ai.ts`). It is never prefixed with `NEXT_PUBLIC_` and never included in browser client bundles.
2. **Server Actions Shield:**
   All student queries flow through Next.js Server Actions (`askAITutorAction`), preventing direct client-to-API network calls.
3. **Graceful Offline Mode:**
   If no API key is configured, the server does not throw uncaught errors. Instead, it returns a structured setup guide with textbook context and offers instant human mentor submission.
