# ShikshaSetu — Chapter Data Validation & Video Mapping Audit

**Date of Execution:** November 2026  
**Curriculum Standard:** CBSE & NCERT 2026–27  
**Database Engine:** PostgreSQL via Prisma ORM  

---

## 1. Overview of Validated Data

Every chapter record in the ShikshaSetu database contains:
- `chapterNumber`: Accurate sequence number according to the official NCERT textbook.
- `title`: Official title verbatim from the 2026–27 edition.
- `textbookName`: Verified title (e.g. *Ganita Prakash*, *Curiosity*, *Exploring Society*).
- `theme`: Multi-part designations (e.g. Part I vs Part II for Class 8 Math).
- `academicSession`: Hardcoded to "2026-27".
- `board`: "CBSE / NCERT".
- `syllabusStatus`: "CURRENT_2026_27".
- `topics`: Granular sub-topics mapped with conceptual order.
- `videos`: Magnet Brains video lectures with YouTube ID, duration, and approval status.
- `questions` & `notes`: Smart practice questions and chapter revision points.

---

## 2. Class-by-Class Chapter Counts & Video Mapping Breakdown

### Class 6
- **Mathematics (Ganita Prakash):** 10 Chapters, 100 Lessons, 200 Learning Videos
- **Science (Curiosity):** 12 Chapters, 100 Lessons, 200 Learning Videos
- **Social Science (Exploring Society):** 14 Chapters, 97 Lessons, 194 Learning Videos
- **English (Poorvi):** 5 Units, 72 Lessons, 144 Learning Videos
- **Hindi (Malhar):** 13 Chapters, 36 Lessons, 72 Learning Videos
- **Sanskrit (Deepakam):** 16 Chapters, 88 Lessons, 176 Learning Videos
- **Computer:** 6 Chapters, 6 Lessons

### Class 7
- **Mathematics (Ganita Prakash Parts I & II):** 12 Chapters, 88 Lessons, 156 Learning Videos
- **Science (Curiosity):** 12 Chapters, 112 Lessons, 200 Learning Videos
- **Social Science (Exploring Society Parts I & II):** 12 Chapters, 112 Lessons, 200 Learning Videos
- **English (Poorvi):** 8 Units, 83 Lessons, 150 Learning Videos
- **Hindi (Malhar):** 10 Chapters, 45 Lessons, 70 Learning Videos
- **Sanskrit (Deepakam):** 15 Chapters, 63 Lessons, 106 Learning Videos
- **Computer:** 6 Chapters, 6 Lessons

### Class 8
- **Mathematics (Ganita Prakash Part I & Part II):** 14 Chapters, 62 Lessons, 134 Learning Videos
  - *Part I (Ch 1–7):* A Square and A Cube, Power Play, A Story of Numbers, Quadrilaterals, Number Play, We Distribute Yet Things Multiply, Proportional Reasoning-1.
  - *Part II (Ch 8–14):* Fractions in Disguise, The Baudhayana-Pythagoras Theorem, Proportional Reasoning-2, Exploring Some Geometric Themes, Tales by Dots and Lines, Algebra Play, Area.
- **Science (Curiosity):** 13 Chapters, 113 Lessons, 200 Learning Videos
  - *Chapters 1–13:* Exploring Investigative World, Invisible Living World, Health, Electricity Magnetic & Heating Effects, Exploring Forces, Pressure Winds Storms & Cyclones, Particulate Nature of Matter, Elements Compounds Mixtures, Solutions, Light, Sky & Astronomy, Nature Harmony, Earth Life Sustaining Planet.
- **Social Science (Exploring Society):** 17 Chapters, 91 Lessons, 148 Learning Videos
- **English (Poorvi):** 8 Units, 84 Lessons, 152 Learning Videos
- **Hindi (Malhar):** 10 Chapters, 54 Lessons, 88 Learning Videos
- **Sanskrit (Deepakam):** 13 Chapters, 64 Lessons, 108 Learning Videos
- **Computer & Digital Skills:** 6 Chapters, 6 Lessons

### Class 9
- **Mathematics (NCERT):** 12 Chapters, 200 Lessons, 401 Learning Videos
- **Science (NCERT):** 12 Chapters, 136 Lessons, 248 Learning Videos
- **Social Science (NCERT):** 19 Chapters, 40 Lessons, 42 Learning Videos
- **English (Beehive & Moments):** 13 Chapters, 131 Lessons, 244 Learning Videos
- **Hindi (Course A):** 15 Chapters, 34 Lessons, 48 Learning Videos
- **Hindi (Course B):** 13 Chapters, 88 Lessons, 176 Learning Videos
- **Sanskrit (Shemushi):** 10 Chapters, 10 Lessons
- **Computer:** 6 Chapters, 6 Lessons

### Class 10
- **Mathematics (NCERT):** 14 Chapters, 299 Lessons, 599 Learning Videos
- **Science (NCERT):** 13 Chapters, 322 Lessons, 618 Learning Videos
- **Social Science (NCERT):** 22 Chapters, 100 Lessons, 156 Learning Videos
- **English (First Flight & Footprints):** 13 Chapters, 30 Lessons, 42 Learning Videos
- **Hindi (Kshitij 2 & Kritika 2):** 13 Chapters, 29 Lessons, 36 Learning Videos
- **Sanskrit (Shemushi 2):** 11 Chapters, 28 Lessons, 36 Learning Videos
- **Computer:** 6 Chapters, 6 Lessons

---

## 3. Data Integrity Verification Rules Applied

1. **No Mixed Syllabus:** Pre-2024 chapters (such as old Class 8 "Rational Numbers") are not listed under Class 8 Ganita Prakash.
2. **Duplicate Video Suppression:** Deduplicated in queries and UI using unique `youtubeVideoId` mapping.
3. **Approved Video Filter:** Only videos marked `isApproved: true` are served to students.
4. **Direct Workspace Navigation:** Every chapter card provides an unbroken link directly to `/learn/[class]/[subjectCode]/[chapterId]`.
