# ShikshaSetu — Dedicated Chapter Learning Workspace Implementation
**Document Version:** 1.0.0  
**Target Route:** `/learn/[class]/[subject]/[chapterId]`  
**Layout Architecture:** 3-Column / Dual-Pane Responsive (Left Chapter Nav + Center Video/Tabs + Right Docked AI Tutor)  
**Theme:** Leaf Green Design System (`#2E7D4E`, `#18261E`, `#FAF8F5`, `#E2E8E0`)  

---

## 1. Overview & Architecture

Every textbook chapter across Classes 6–10 now has a dedicated, professional learning workspace located at:
```
/learn/[class]/[subject]/[chapterId]
```
For example:
- Class 8 Mathematics, Chapter 1: `/learn/8/mathematics/cmubfshvi000tltnci4lc7vxu`
- Class 6 Mathematics, Chapter 1: `/learn/6/mathematics/cuid-ch1`
- Class 10 Science, Chapter 1: `/learn/10/science/cuid-ch1`

The workspace eliminates disjointed page hopping by consolidating all learning activities (Video Lectures, Smart Practice, Real-time AI Doubts, Important Points, Reading Notes, and Milestone Tracking) into a unified layout.

---

## 2. Layout Structure (Matching Reference Design)

### 2.1 Left Sidebar (Chapter Navigation, ~220px)
The sidebar stays fixed on desktop viewports (`lg:sticky lg:top-20`) and provides 1-click access to 7 distinct workspace tabs:

| Tab | Label | Lucide Icon | Active State |
| :--- | :--- | :--- | :--- |
| `overview` | **Chapter Overview** | `LayoutGrid` | Light green pill, green text |
| `lectures` | **Watch Lectures** | `PlayCircle` | Green left border, `#EBF5EE` background, `#2E7D4E` text |
| `practice` | **Practice Questions** | `Target` | Light green pill, green text |
| `doubt` | **Ask Doubt (AI)** | `MessageSquare` | Light green pill, green text |
| `points` | **Important Points** | `Sparkles` | Light green pill, green text |
| `notes` | **Chapter Notes** | `FileText` | Light green pill, green text |
| `progress` | **My Progress** | `BarChart2` | Light green pill, green text |

### 2.2 Center Column (Video & Learning Hub)
In **Watch Lectures** mode:
1. **Video Player Container:**
   - Safe YouTube embed (`youtube-nocookie.com`).
   - Title: `Lecture [N]: [lectureTitle]`.
   - Meta: `Topic: [topicName] | Duration: [duration]`.
   - Action: `Mark as Complete` outline button.
2. **Sub-Tabs Under Video:**
   - `This Lecture` (active green pill with play icon)
   - `Important Points` (sparkles icon)
   - `Practice Questions` (target icon)
   - `Resources` (folder icon)
3. **Key Highlights Card:**
   - Displays bulleted key points taught in the active lecture with green checkmarks and open book illustration.
4. **Lecture Playlist:**
   - Switcher card showing all mapped chapter videos with durations and active playing status.

### 2.3 Right Column (Docked AI Tutor – Ask Doubt Panel, ~390px)
- **Header:** Robot icon, `AI Tutor – Ask Doubt`, `● Chapter Context Active` green pill.
- **Current Context Box:**
  - Class & Subject
  - Chapter Title
  - Active Lecture title with play icon
  - `Change` shortcut button
- **Mode Toggle:**
  - `Current Lecture` (play icon)
  - `Entire Chapter` (book icon)
- **Chat Stream:**
  - Anonymized user messages and grounded AI Tutor responses.
  - Step-by-step calculations and visual representations (number lines, ASCII diagrams).
- **Follow-Up Action Chips:**
  - `Explain more simply`
  - `Give an example`
  - `Step by step`
  - `Ask me a question`
  - `Similar problem`
- **Input Bar:** Text field, attachment paperclip icon, green circular send button.

---

## 3. Detailed Workspace Sections

### 3.1 Chapter Overview
- Curriculum topics breakdown list with direct "Watch Topic" shortcuts.
- Key metrics: Topics count, video lessons count, practice questions count, estimated completion time.

### 3.2 Practice Questions
- Dedicated assessment suite with modes (`Quick 5`, `Chapter 10`, `Full Practice`) and difficulty filters (`Easy`, `Medium`, `Hard`).
- Instant scoring and *"Ask AI Tutor about this question"* button.

### 3.3 Important Points & Revision Notes
- Categorized into Key Concepts, Definitions, Formulas, Common Pitfalls, and Exam Focus Tips.
- Real-time bookmarking persisted in database.

### 3.4 Chapter Notes
- Structured reading text covering core principles and NCERT in-text study advice.
- Built-in "Print Notes" button (`window.print()`).

### 3.5 My Progress
- Visual progress bar tracking lectures watched in this chapter.
- Practice question attempt status and curriculum compliance indicators.
