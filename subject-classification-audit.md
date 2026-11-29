# Subject Classification Audit (CBSE / NCERT 2026–27)

## Overview
Generic `Computer & Digital Skills` / `Computer` courses across Classes 6–10 had `0` lessons and `0` lecture videos in the database and were incorrectly grouped alongside primary academic subjects. All classes have now been reclassified cleanly according to the CBSE / NCERT 2026–27 curriculum using schema fields `Subject.subjectGroup`, `Subject.isMandatory`, and `Subject.isOptional`.

## Subject Taxonomy by Class

### Classes 6, 7, and 8
- **Main Academic Subjects (`ACADEMIC`):**
  - `Mathematics` (`MATH-6`, `MATH-7`, `MATH-8`)
  - `Science` (`SCI-6`, `SCI-7`, `SCI-8`)
  - `Social Science` (`SST-6`, `SST-7`, `SST-8`)
  - `English` (`ENG-6`, `ENG-7`, `ENG-8`)
  - `Hindi` (`HIN-6`, `HIN-7`, `HIN-8`)
  - `Sanskrit` (`SKT-6`, `SKT-7`, `SKT-8`)
- **Skill & Additional Subjects (`SKILL_VOCATIONAL`, mandatory):**
  - `Kaushal Bodh — Vocational Education` (`KB-6`, `KB-7`, `KB-8`, reclassified from `COMP-6/7/8`, 6 NCERT projects per grade)
  - `Art Education` (*Kriti* — `ART-6`, `ART-7`, `ART-8`, 4 chapters per grade)
  - `Physical Education and Well-being` (*Khel Yatra* — `PE-6`, `PE-7`, `PE-8`, 4 chapters per grade)

### Class 9
- **Main Academic Subjects (`ACADEMIC`):** `MATH-9`, `SCI-9`, `SST-9`, `ENG-9`, `HIN-9`, `SKT-9`
- **Skill & Additional (`SKILL_VOCATIONAL`, mandatory):** `KV-9` (`Kaushal Vikas — Vocational Education`, 4 units, reclassified from `COMP-9`)
- **Optional Electives / Course Variants (`OPTIONAL_ELECTIVE`, `isOptional: true`):**
  - `IT-9` (`Information Technology (402)`, 5 units)
  - `HIN-9B` (`Hindi (Course B)`)

### Class 10
- **Main Academic Subjects (`ACADEMIC`):** `MATH-10`, `SCI-10`, `SST-10`, `ENG-10`, `HIN-10` (`Hindi (Course A)`), `SKT-10`
- **Optional Skill Electives & Course Variants (`OPTIONAL_ELECTIVE`, `isOptional: true`):**
  - `CA-10` (`Computer Applications (165)`, reclassified from `COMP-10`, 4 units)
  - `IT-10` (`Information Technology (402)`, 4 units)
  - `AI-10` (`Artificial Intelligence (417)`, 4 units)
  - `HIN-10B` (`Hindi (Course B)`, 15 chapters)

## Learner Visibility Rules (`filterVisibleSubjects`)
Implemented in `src/lib/learning/video-counts.ts` and enforced on `/learn/[class]`, `/learn`, `/dashboard/learner`, and `/learner/practice`:
- Learners always see `ACADEMIC` and mandatory `SKILL_VOCATIONAL` subjects for their enrolled class.
- Optional electives (`IT-9`, `CA-10`, `IT-10`, `AI-10`) and alternate course tracks (`HIN-10B`) are hidden by default and displayed only when selected in `Learner.selectedOptionalSubjectsJson` / `Learner.hindiCourseVariant` (configurable via `/api/practice/preferences`) or viewed by an Admin.
