# ShikshaSetu — Important Points & Revision Notes Audit Report
**Document Version:** 1.0.0  
**Curriculum Baseline:** CBSE & NCERT Rationalised 2026–27 (Classes 6–10)  
**Database Persistence:** `ChapterImportantPoint` Model  

---

## 1. Executive Summary

The Important Points & Revision Notes module provides high-yield revision material for every textbook chapter in Classes 6–10. Designed for last-minute exam preparation and conceptual synthesis, each point is categorized according to strict pedagogical taxonomy, paired with official CBSE examiner tips, and equipped with personalized bookmarking.

---

## 2. Taxonomy of Chapter Points

Every point stored in the database belongs to one of five official learning categories:

| Category Code | Display Name | UI Badge Color | Purpose & Content |
| :--- | :--- | :--- | :--- |
| `KEY_CONCEPT` | **Key Concept** | Leaf Green (`#EBF5EE`, `#2E7D4E`) | Core foundational laws, scientific phenomena, and mathematical theories. |
| `DEFINITION` | **Definition** | Azure Blue (`#EFF6FF`, `#1E40AF`) | Strict NCERT-standard definitions required for full marks in definitions questions. |
| `FORMULA` | **Formulas & Rules** | Royal Purple (`#F3E8FF`, `#6B21A8`) | Mathematical equations, SI units, reaction conditions, and grammar rules. |
| `COMMON_MISTAKE` | **Common Pitfall** | Warm Amber (`#FEF3C7`, `#92400E`) | Frequent student misconceptions and calculation errors identified in CBSE examiner reports. |
| `EXAM_POINT` | **Exam Focus Tip** | Coral Red (`#FEE2E2`, `#991B1B`) | High-yield 3-mark and 5-mark answer guidelines, diagram labeling rules, and marking criteria. |

---

## 3. Database Model & Persistence

Points are stored in the PostgreSQL database using the `ChapterImportantPoint` table:

```prisma
model ChapterImportantPoint {
  id              String    @id @default(cuid())
  chapterId       String
  chapter         Chapter   @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  topicId         String?
  lectureVideoId  String?
  category        String    @default("KEY_CONCEPT")
  title           String
  content         String
  examTip         String?
  sourceReference String?
  isBookmarked    Boolean   @default(false)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([chapterId])
  @@index([category])
}
```

---

## 4. Features & Interaction Workflows

### 4.1 Real-Time Bookmarking
Students can bookmark any point for quick pre-exam review by clicking the bookmark icon.
The state is toggled optimistically in the client and persisted via the `toggleBookmarkPointAction` server action.

### 4.2 Keyword Search & Real-Time Filtering
Students can search for specific terminology (e.g., *"rational"*, *"number line"*, *"photosynthesis"*, *"quadratic"*) using the built-in search bar.

### 4.3 Deep Dive via AI Tutor
Each card features an **"Ask AI"** button. Clicking this passes the exact point title and NCERT context into Setu AI Tutor for immediate demonstration.
