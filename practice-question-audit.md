# ShikshaSetu — Smart Practice Questions Audit & Implementation Report
**Document Version:** 1.0.0  
**Curriculum Baseline:** CBSE & NCERT 2026–27 (Classes 6–10)  
**Database Persistence:** `Question` and `PracticeAttempt` Models  

---

## 1. Executive Summary

ShikshaSetu's Smart Practice Question module provides curriculum-grounded assessment for every chapter in Classes 6–10. Questions are not static mockups; they are dynamically served from the PostgreSQL database, scored in real-time, backed by official NCERT explanations, and connected to Setu AI Tutor via a 1-click query escalation workflow.

---

## 2. Question Architecture & Classification

### 2.1 Question Types
1. **MCQ (Multiple Choice Questions):** Four distinct options with one unambiguously correct choice.
2. **TRUE_FALSE:** Binary conceptual statements verifying common student misconceptions.
3. **SHORT_ANSWER / NUMERICAL:** Analytical problems requiring stepwise formula substitution and standard SI unit verification.

### 2.2 Difficulty Calibration
- **Easy:** Fundamental definitions, direct NCERT recall, and basic classifications.
- **Medium:** Conceptual applications, 2-step problem-solving, and relation comparisons.
- **Hard:** Multi-step analytical problems, CBSE board case-study questions, and higher-order thinking (HOTS).

### 2.3 Quiz Modes
- **Quick 5:** Rapid 5-question conceptual diagnostic (ideal for quick revision before class).
- **Chapter 10:** Standard 10-question chapter test covering core topics evenly.
- **Full Practice:** Comprehensive test evaluating the entire chapter question pool.

---

## 3. Database Attempt Tracking & Persistence

Every answer submitted by a student is permanently logged into the `PracticeAttempt` table:

```prisma
model PracticeAttempt {
  id               String    @id @default(cuid())
  learnerId        String
  learner          Learner   @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  questionId       String
  question         Question  @relation(fields: [questionId], references: [id], onDelete: Cascade)
  submittedAnswer  String
  isCorrect        Boolean
  timeTakenSeconds Int       @default(30)
  createdAt        DateTime  @default(now())

  @@index([learnerId])
  @@index([questionId])
}
```

---

## 4. "Ask AI Tutor About This Question" Workflow

Every question card contains a dedicated **"Ask AI Tutor"** button.

### User Flow:
1. When a student struggles with a problem or receives an incorrect score, clicking "Ask AI Tutor" immediately switches the workspace to the **Ask AI Doubt** tab.
2. The prompt is automatically pre-filled with the exact question text, the correct answer, and a request for a step-by-step breakdown:
   > *"Please explain this practice question from [Chapter Title]: '[Question Text]' and tell me why the correct answer is '[Correct Answer]'."*
3. Setu AI Tutor analyzes the question within the chapter context, explains why the student's choice was incorrect, and provides memory tricks and analogies to prevent repeat errors.
