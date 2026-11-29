# ShikshaSetu — Real-Time Subject-Aware Syllabus Search Test Report

**Component Tested:** `ClassSyllabusView`  
**Route Tested:** `/learn/[class]` and `/learn`  
**Search Features Tested:** Debouncing (250ms), partial matching, chapter title search, topic search, textbook search, number search, cross-subject search, clear action, and empty state.

---

## 1. Test Scenarios & Execution Matrix

| Test ID | Search Input Query | Active Scope | Expected Matched Result | Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **ST-01** | `"Square"` | Class 8 Mathematics | Chapter 1: *A Square and A Cube* matches instantly | **PASS** |
| **ST-02** | `"Chapter 1"` / `"ch 1"` | Class 8 Mathematics | Matches Chapter 1 (*A Square and A Cube*) | **PASS** |
| **ST-03** | `"Pythagoras"` | Class 8 Mathematics | Matches Chapter 9: *The Baudhayana-Pythagoras Theorem* | **PASS** |
| **ST-04** | `"Force"` | Class 8 Science | Matches Chapter 5: *Exploring Forces* and topic nodes | **PASS** |
| **ST-05** | `"Ganita Prakash"` | Class 8 (All Subjects) | Matches all 14 chapters under Mathematics textbook | **PASS** |
| **ST-06** | `"Curiosity"` | Class 8 (All Subjects) | Matches all 13 chapters under Science textbook | **PASS** |
| **ST-07** | `"Poorvi"` | Class 8 (All Subjects) | Matches all 8 units under English textbook | **PASS** |
| **ST-08** | `"xyzunknownterm"` | Active Subject | Returns 0 chapters and displays helpful empty state with "Clear Search" button | **PASS** |
| **ST-09** | Clear Button (X) Click | Active Search | Instantly resets search input and restores full chapter list | **PASS** |
| **ST-10** | Rapid typing (5 keys in 100ms) | Active Search | Debounced smoothly by 250ms with no jitter or race condition | **PASS** |

---

## 2. Empty State Validation

When a query yields 0 results (e.g. searching for a non-existent chapter or mistyped term):
- Displays clear, clean empty card with SVG search icon.
- Displays message: `No chapters found matching "<query>". Try adjusting your keywords or clearing the active filters.`
- Provides two actionable recovery CTAs:
  1. `"Clear Search"` — immediately clears the search bar.
  2. `"Search All Subjects"` — switches scope from single subject to all subjects in the enrolled grade.

---

## 3. Keyboard & Accessibility Test

- Search input has appropriate placeholder and focus rings (`focus:ring-[#2E7D32]/10`).
- Clear button has `title="Clear search"` and keyboard activation via Enter/Space.
- Tab navigation between search bar, subject pills, part filters, and chapter workspace links is completely unobstructed.
