# Ask Doubt UI & UX Audit

**Target Pages & Components:**
- Canonical Workspace: `src/app/learner/ask-doubt/page.tsx` + `src/components/learning/AskSetuPageClient.tsx`
- Shared Chat Component: `src/components/learning/AITutorChat.tsx`
- Markdown & LaTeX Renderer: `src/components/learning/MarkdownMathRenderer.tsx`
- Connected Views: `Navbar.tsx`, `LearnerCollapsibleSidebar.tsx`, `ChapterWorkspaceView.tsx`, `SubjectLearningContentView.tsx`, `VideoAndNotesPlayer.tsx`, `PracticeQuestionsView.tsx`, `ImportantPointsView.tsx`, `LearnerDoubtsView.tsx`, `ClassSyllabusView.tsx`, `AskAITutorModal.tsx`

---

## 1. Visual & Structural Clutter Removed

Recursive static source scan (`Get-ChildItem src -Recurse | Select-String "\bBot\b|Supervised Academic Doubt|Supervised & Safe"`) confirmed **0 remaining occurrences** across `src/`:
- Removed all purple `<Bot />` robot avatars and decorative robot UI.
- Removed oversized `"Supervised Academic Doubt Resolution"` and `"Supervised & Safe"` badges, duplicate headings, giant purple `Current Context:` summary boxes, and redundant tabs.
- Removed misleading `"certified educators"` copy from AI tutor components; the optional human mentor queue (`LearnerDoubtsView`, `VideoAndNotesPlayer`) is separated and accurately labelled **`Ask Volunteer Mentors`**.
- Zero emojis or cartoon 3D artwork added; standardized on Lucide React stroke icons (`MessageCircle`, `BookOpen`, `GraduationCap`, `Lightbulb`, `Send`, `Clock`, `Paperclip`, `ShieldCheck`, `Square`, `Trash2`, `Plus`, `X`).

---

## 2. Clean Ask Setu Layout & Features Verified

- **Header:** Calm off-white/leaf-green header displaying **`Ask Setu`** and `"Your learning companion. Ask anything about your lesson."` with compact `History` (`Clock`), `New` (`Plus`), and `Full Page` controls.
- **Compact Context Strip:** Single inline strip (e.g., `Class 8 · Mathematics · Chapter 1 · Lecture 1`) plus `Current Lecture` | `Entire Chapter` compact segmented selector, and Subject/Chapter/Lecture pickers only when opened without active chapter context or on `/learner/ask-doubt`.
- **Greeting & Suggestions:** `"Namaste! What would you like to understand today?"` with exactly 3 compact quick-start buttons (`Explain this lesson`, `Give an example`, `Help me solve a question`).
- **Markdown & Math Formatting:** `MarkdownMathRenderer` normalizes `\[...\]` / `\(...\)` to `$...$` / `$$...$$` and renders via `react-markdown`, `remark-gfm`, `remark-math`, and local bundled `rehype-katex` (`katex/dist/katex.min.css`).
- **Streaming Composer:** Pinned bottom input (`Ask your doubt here...`), `Enter` send / `Shift+Enter` newline, image attachment preview (`PNG/JPEG/WEBP <= 4 MB`), seamless 3-language selector (`English` | `हिंदी` | `Hinglish`), `"Setu is thinking..."` pre-token indicator, duplicate-submit lock, and **`Stop`** (`AbortController`) generation cancel control.

---

## 3. Verified Route Rendering Checks

All 7 affected Next.js 16 SSR routes returned **`HTTP 200`** with `leaksKey=false`:
- `/learner/ask-doubt` (unauthenticated Sign In gate + authenticated full Ask Setu view)
- `/learner/ask-doubt?chapterId=...&videoId=...&mode=CURRENT_LECTURE`
- `/dashboard/learner`
- `/learn/8`
- `/learn/8/math-8`
- `/learn/8/math-8/[chapterId]`
- `/learn/lesson/[lessonId]`

> **Note:** Interactive Chrome DevTools DOM/viewport inspection could not run because `DevToolsActivePort` (Chrome remote debugging) was not enabled on the local host.
