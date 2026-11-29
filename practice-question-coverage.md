# Practice Question Coverage Report

## Database Inventory Summary
Audited from PostgreSQL (`scripts/audit-db-coverage.mjs`):
- **Total Validated Questions:** `318`
- **Source & Provenance Breakdown:**
  - `CURATED_NCERT` (`isPyq = false`): `101`
  - `OFFICIAL_PYQ` (`isPyq = true`): `22`
  - `AI_GENERATED_VERIFIED` (`isPyq = false`, Gemini schema-validated): `195`

> Note on Batch AI Hydration: `scripts/hydrate-practice-gemini.mjs` inserted `195` AI-validated NCERT questions across Class 6 chapters before hitting upstream Gemini API free-tier rate/quota (`429`) limits on `132` later batches. Authentic NCERT curated expansion (`scripts/seed-ncert-expansion.mjs`) and curated CBSE PYQs (`scripts/seed-curated-practice-and-pyqs.mjs`) were added so every visible subject in Classes 6–10 has active curriculum questions, while learners can trigger on-demand chapter generation via `POST /api/practice/generate` when API quota is available.

## Class & Subject Coverage

| Class | Subject Coverage (`Questions` / `PYQs`) | Class Total |
| :--- | :--- | :--- |
| **Class 6** | Math `37`, Sci `36`, SST `56`, Eng `20`, Hin `29`, Skt `12`, KB-6 `2`, ART-6 `2`, PE-6 `2` | **`196`** (`0` PYQ) |
| **Class 7** | Math `6`, Sci `17`, SST `3`, Eng `2`, Hin `2`, Skt `1`, KB-7 `1`, ART-7 `1`, PE-7 `1` | **`34`** (`0` PYQ) |
| **Class 8** | Math `8`, Sci `6`, SST `3`, Eng `2`, Hin `2`, Skt `2`, KB-8 `2`, ART-8 `1`, PE-8 `1` | **`27`** (`0` PYQ) |
| **Class 9** | Math `5`, Sci `5`, SST `2`, Eng `1`, Hin `1`, Skt `1`, KV-9 `1`, IT-9 `2` | **`18`** (`0` PYQ) |
| **Class 10** | Math `14` (`9` PYQ), Sci `11` (`6` PYQ), SST `4` (`2` PYQ), Eng `2` (`2` PYQ), Hin A `2` (`1` PYQ), Skt `2` (`1` PYQ), Hin B `2` (`1` PYQ), CA-10 `2`, IT-10 `2`, AI-10 `2` | **`43`** (`22` PYQ) |
