# ShikshaSetu — Strict Learner Class Access Control Test Report

**Security & Access Policy:** Learners enrolled in a specific class (e.g., Class 8) must ONLY be permitted to access and interact with their enrolled class curriculum. URL tampering or manual route manipulation must be prevented at the server and route layers. Only Administrator accounts are permitted to preview/manage curricula across all grades.

---

## 1. Access Control Enforcement Architecture

Access control is enforced at three synchronized tiers:

1. **Server Route Layer (`src/app/learn/[class]/page.tsx`):**
   - Retrieves authenticated user via `getCurrentUser()`.
   - If `user.role === 'LEARNER'` and `user.classLevel !== classNumber`:
     Executes server-side redirect:
     ```typescript
     redirect(`/learn/${user.classLevel}?restricted=true&attempted=${classNumber}`);
     ```
2. **Sub-Route & Chapter Workspace Protection (`src/app/learn/[class]/[subject]/page.tsx` & `[chapterId]/page.tsx`):**
   - If a learner tries to tamper with the URL directly to access another grade's subject or chapter (e.g. `/learn/9/mathematics`), the server layer validates `user.classLevel` before database lookup and redirects immediately.
3. **Client UI Layer (`ClassSyllabusView.tsx`):**
   - For learners (`isLearner === true`), the `6 | 7 | 8 | 9 | 10` grade switcher is completely eliminated from the DOM.
   - Replaced by a verified badge: `"Your Class: Class {currentClass}"`.
   - For administrators (`isAdmin === true`), the "Admin Curriculum Inspector" toolbar with the multi-class switcher is provided for preview and management.

---

## 2. Test Cases & Execution Results

| Test Case | Actor Role | Enrolled Grade | Attempted URL Route | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AC-01** | LEARNER | Class 8 | `/learn/8` | Permitted, renders Class 8 Ganita Prakash & Curiosity | Rendered HTTP 200 | **PASS** |
| **AC-02** | LEARNER | Class 8 | `/learn/9` | Blocked & redirected to `/learn/8?restricted=true&attempted=9` | Redirected 307/308 | **PASS** |
| **AC-03** | LEARNER | Class 8 | `/learn/10` | Blocked & redirected to `/learn/8?restricted=true&attempted=10` | Redirected 307/308 | **PASS** |
| **AC-04** | LEARNER | Class 8 | `/learn/6` | Blocked & redirected to `/learn/8?restricted=true&attempted=6` | Redirected 307/308 | **PASS** |
| **AC-05** | LEARNER | Class 8 | `/learn/9/mathematics` | Blocked & redirected to `/learn/8` | Redirected 307/308 | **PASS** |
| **AC-06** | LEARNER | Class 8 | `/learn/9/mathematics/[chapterId]` | Blocked & redirected to `/learn/8` | Redirected 307/308 | **PASS** |
| **AC-07** | LEARNER | Class 8 | Notice Banner on Redirect | Displays amber alert explaining student is enrolled in Class 8 | Rendered Alert Banner | **PASS** |
| **AC-08** | LEARNER | Class 8 | UI Class Switcher Presence | 6\|7\|8\|9\|10 pills NOT present for learner | Hidden from DOM | **PASS** |
| **AC-09** | ADMIN | Any | `/learn/6`, `/7`, `/8`, `/9`, `/10` | Full administrative preview and switching enabled | Rendered Admin Inspector | **PASS** |
| **AC-10** | GUEST | Unauthenticated | `/learn/8` | Educational preview allowed without progress tracking | Rendered Preview Badge | **PASS** |

---

## 3. Child Safety & POCSO Compliance Note

- Strict grade separation protects minors from encountering inappropriate age-mismatched content.
- No public user-to-user messaging channels exist on syllabus or learning pages.
- Learner profiles are anonymized with school-scoped access.
