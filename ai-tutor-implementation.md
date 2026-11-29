# ShikshaSetu — AI Tutor Implementation Report
**Document Version:** 1.0.0  
**Curriculum Baseline:** CBSE & NCERT Rationalised Curriculum 2026–27  
**Coverage:** Classes 6, 7, 8, 9, 10  
**Compliance Standards:** POCSO Act & Juvenile Justice Act Compliant Child-Safe Platform  

---

## 1. Executive Summary

ShikshaSetu has implemented a **unified, chapter-grounded AI Tutor system** ("Setu AI Tutor") designed to replace disparate, basic doubt forms across the platform with a single intelligent educational companion. Rather than operating as an isolated generic chatbot, Setu AI Tutor automatically detects the student's exact academic context (Class, Subject, Textbook Edition, Chapter, Topic, Lecture Video, and Timestamp), grounds every explanation in official NCERT 2026–27 curriculum standards, adapts its pedagogy to the student's grade level, and maintains strict child protection boundaries.

---

## 2. Universal Access & Single System Architecture

Setu AI Tutor is accessible through multiple entry points across the platform, all powered by the same reusable components and server actions:

| Entry Point | Location | Auto-Detected Context |
| :--- | :--- | :--- |
| **Chapter Learning Workspace** | `/learn/[class]/[subject]/[chapterId]` (Docked Right Pane & Tab 4) | Class, Subject, Chapter, Topic, Selected Lecture |
| **Lecture Video Player** | `/learn/[class]/[subject]/[chapterId]` & `/learn/lesson/[lessonId]` | Exact video title, timestamp, chapter, subject |
| **Smart Practice Questions** | `/learn/[class]/[subject]/[chapterId]` (Ask AI Button on each question) | Question prompt, correct answer, explanation, chapter |
| **Important Points Hub** | `/learn/[class]/[subject]/[chapterId]` (Ask AI Button on each point) | Point concept, category, textbook citation |
| **Learner Dashboard** | `/dashboard/learner` (Ask a Doubt Tab) | Class, Subject dropdown, Chapter dropdown |
| **Global Navigation Bar** | Site-wide Navbar ("Ask AI Tutor" button) | Grade-level & subject selection modal |
| **Subject Hub** | `/learn/[class]/[subject]` | Class, Subject, current chapter list |

---

## 3. Automatic Context Detection Pipeline

When a student queries the AI Tutor, the client automatically constructs an `AIDoubtContext` object:

```typescript
export interface AIDoubtContext {
  studentId?: string;
  studentRollAlias?: string;      // POCSO-compliant (e.g., LRN-4821)
  studentClass: number;           // 6, 7, 8, 9, 10
  board?: string;                 // 'CBSE'
  academicSession?: string;       // '2026-27'
  subject: string;                // e.g., 'Science', 'Mathematics'
  textbookEdition?: string;       // 'NCERT Rationalised 2026-27'
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  chapterDescription?: string;
  topicTitle?: string;
  lectureVideoId?: string;
  lectureTitle?: string;
  videoTimestampSeconds?: number;
  contextMode: 'CURRENT_LECTURE' | 'ENTIRE_CHAPTER';
  language: 'English' | 'Hindi' | 'Hinglish';
}
```

### Context Indicators:
The UI permanently displays a prominent context badge:
`Class 8 • Mathematics • Chapter 1: Rational Numbers • Lecture 2: Representation of Rational Numbers on Number Line`

If the student toggles between **Current Lecture** and **Entire Chapter**, the prompt dynamically adapts its grounding to either the specific video lecture or the broad chapter curriculum.

---

## 4. Grounding & Pedagogical Adaptation

### 4.1 Grade-Specific Pedagogy Rules:
1. **Middle School (Classes 6–7):**
   - Simple vocabulary and welcoming tone.
   - Conceptual analogies rooted in everyday items (kitchen objects, toys, sports, nature).
   - Direct explanations without overwhelming algebraic derivations.
2. **Foundation Secondary (Classes 8–9):**
   - Step-by-step logical reasoning and cause-and-effect breakdowns.
   - Clear formal definitions paired with practical illustrations.
   - For Mathematics: Step-by-step calculations and visual representations (such as number lines or diagrams).
3. **Board Examination Focus (Class 10):**
   - Precise technical keywords aligned with CBSE marking schemes.
   - Structured 3-mark and 5-mark answer frameworks.
   - Explicit warnings about common board exam mistakes and examiner pitfalls.
   - Formula and theorem callouts.

### 4.2 Multi-Language Support:
- **English:** Clean, grammatically structured academic English.
- **Hindi (हिंदी):** Pure Devanagari script educational Hindi with standard textbook terms.
- **Hinglish:** Natural bilingual classroom phrasing (e.g., *"Number line par -3/4 represent karne ke liye..."*).

### 4.3 Grounding Attribution:
Every AI response clearly labels its source material:
- `[NCERT Textbook]`: Official NCERT Rationalised textbook chapter.
- `[Lecture Video]`: Timestamped video lesson from approved Magnet Brains/NCERT repository.
- `[General Knowledge]`: Explicitly tagged if the concept expands beyond the NCERT syllabus.

---

## 5. Child Safety & POCSO Compliance

1. **Identity Anonymization:**
   Students are never identified by real names or email addresses in AI prompts or logs. The server hashes student identifiers into anonymized aliases (`LRN-xxxx`).
2. **Strict Educational Guardrails:**
   The system prompt explicitly commands the AI to reject any non-educational, violent, explicit, romantic, or personal inquiries.
3. **No Adult-Child Direct Chat:**
   Mentor teacher escalations are asynchronous and public to institution coordinators and platform administrators. No private one-on-one messaging channels exist.

---

## 6. Database Schema & Persistence

Two dedicated PostgreSQL tables store full conversation threads and messages:

```prisma
model AIConversation {
  id              String        @id @default(cuid())
  learnerId       String
  learner         Learner       @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  chapterId       String
  chapter         Chapter       @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  lectureVideoId  String?
  contextMode     String        @default("CURRENT_LECTURE")
  language        String        @default("English")
  title           String?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  messages        AIMessage[]

  @@index([learnerId])
  @@index([chapterId])
}

model AIMessage {
  id                   String         @id @default(cuid())
  conversationId       String
  conversation         AIConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  role                 String         // "user" or "assistant"
  content              String
  contextMode          String?
  sourceReferencesJson String?        @default("[]")
  followUpsJson        String?        @default("[]")
  createdAt            DateTime       @default(now())

  @@index([conversationId])
}
```

---

## 7. Graceful Fallback & Setup Mode

When `AI_API_KEY` is not present in `.env`:
1. The AI Tutor does **not** crash or generate hallucinated responses.
2. It presents a clean **Setup Mode Notice** with clear administrator instructions to set `AI_API_KEY` in environment variables.
3. It presents verified syllabus context and learning advice for the current chapter.
4. It provides a direct **"Ask Mentor Teacher"** button that submits the doubt to human educators via `submitMentorDoubtAction` in one click.
