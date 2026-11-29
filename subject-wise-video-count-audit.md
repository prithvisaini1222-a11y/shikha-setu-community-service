# Subject-Wise Video Count Audit

## Root Cause Fixed
Previously, `ClassSyllabusView.tsx` displayed total **chapter** counts in the `All Subjects` tab badge (e.g., `76` for Class 8) and chapter counts on individual subject tabs, rather than verified distinct video counts.

## Server-Side Deduplication Method
Implemented in `src/lib/learning/video-counts.ts` (`getChapterUniqueVerifiedVideoIds`, `getSubjectUniqueVerifiedVideoIds`, `getClassUniqueVerifiedVideoIds`):
- Filters strictly to `CURRENT_2026_27` chapters and videos matching `isVerifiedCurrentLecture` (`mappingStatus === 'VERIFIED'`, non-PYQ, not `PREVIOUS_EDITION`, `isApproved !== false`).
- Deduplicates across topics and chapters using unique `youtubeVideoId` (`Set<string>`).
- Displays `X Chapters` and `Y Videos` separately on UI badges (`{totalVideosCount} Videos` on `All Subjects`, `{videoCount} Videos` on lecture subjects, `{chCount} Units` on activity-only skill subjects with 0 videos).

## Verified Database Counts (`scripts/audit-db-coverage.mjs`)

| Class | Main Academic Subjects (Unique Verified Videos) | Skill / Additional | Class Unique Total |
| :--- | :--- | :--- | :--- |
| **Class 6** | Math `164`, Sci `93`, SST `118`, Eng `71`, Hin `35`, Skt `69` | KB-6 `0`, ART-6 `0`, PE-6 `0` | **`550 Videos`** |
| **Class 7** | Math `83`, Sci `87`, SST `117`, Eng `60`, Hin `24`, Skt `26` | KB-7 `0`, ART-7 `0`, PE-7 `0` | **`397 Videos`** |
| **Class 8** | Math `75`, Sci `93`, SST `52`, Eng `60`, Hin `23`, Skt `27` | KB-8 `0`, ART-8 `0`, PE-8 `0` | **`330 Videos`** |
| **Class 9** | Math `78`, Sci `158`, SST `72`, Eng `68`, Hin `35`, Skt `22` | KV-9 `0`, IT-9 `0` | **`433 Videos`** |
| **Class 10** | Math `635`, Sci `415`, SST `331`, Eng `146`, Hin A `50`, Skt `94` | Hin B `57` (optional track), CA-10 `0`, IT-10 `0`, AI-10 `0` | **`1,671 Videos`** (default) / **`1,728 Videos`** (with Hindi B) |

## Live SSR Verification (`scripts/test-practice-and-counts-e2e.mjs`)
- Confirmed `/learn/6` renders `550 Videos`
- Confirmed `/learn/7` renders `397 Videos`
- Confirmed `/learn/8` renders `330 Videos`
- Confirmed `/learn/9` renders `433 Videos`
- Confirmed `/learn/10` renders `1671 Videos` for default learner profile
