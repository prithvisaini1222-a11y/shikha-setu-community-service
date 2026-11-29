# Duplicate, Previous Edition, Unmatched & Broken Videos Audit

Generated from live PostgreSQL & repair pipeline state (`2026-11-27T21:26:17.940Z`). No database records or learner watch history were deleted.

| Classification | Count | Handling Policy |
|---|---:|---|
| `PREVIOUS EDITION` | 705 | Retained in DB (`syllabusStatus = 'PREVIOUS_EDITION'`, `isApproved = false`), hidden from normal Classes 6–10 playlists |
| `UNMATCHED` | 285 | Short `<90s` `#Shorts` teasers, promos, and ambiguous records (`chapterId = null`, `isApproved = false`) |
| `BROKEN` | 9 | Synthetic legacy seed IDs verified dead via YouTube oEmbed (HTTP 400/404), disabled (`videoStatus = 'UNAVAILABLE'`) |
| `DUPLICATE` | 62 | Cross-playlist duplicate appearances consolidated cleanly to one canonical `youtubeVideoId` record |

## Broken Synthetic Seed Videos (oEmbed HTTP 400/404)

| YouTube ID | Class | Title | Note |
|---|---:|---|---|
| `P3bY5qT6v0k` | 8 | Linear Equations Word Problems & Step-by-Step Solutions | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `s2v3Nl0rLpE` | 8 | Introduction to Linear Equations in One Variable / Class 8 Maths | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `bAerID24QJg` | 8 | Solving Equations Having Variables on Both Sides / NCERT Class 8 | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `X3jO7vK9f2s` | 8 | Rational Numbers Class 8 Maths - Properties & Operations | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `dK8pQ0wY4nE` | 8 | Representation of Rational Numbers on Number Line / Class 8 | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `m5R7v2L8k1w` | 8 | Understanding Quadrilaterals - Polygons & Angle Sum Property | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `j4N6p9w8k3v` | 8 | Data Handling Class 8 - Frequency Tables, Histograms & Pie Charts | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `k8L1v7n3m9w` | 9 | Class 9 Number Systems Full Chapter Concept & Irrational Numbers | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |
| `w2v8k3m1n5p` | 10 | Class 10 Real Numbers - Fundamental Theorem of Arithmetic & HCF/LCM | Legacy seed placeholder ID failed YouTube oEmbed check (HTTP 400/404); flagged BROKEN. |

## Sample Cross-Playlist Duplicates Consolidated (62 shown of 62)

| YouTube ID | Kept Source | Consolidated Duplicate Source | Title |
|---|---|---|---|
| `jzOd6i8OYSk` | Kshitij Part 2 & Kritika Part 2 | Sparsh & Sanchayan Part 2 | Class 10 Hindi Complete Syllabus - Most Important Questions (Course A & B) |
| `Ml9lHnS3j-A` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2024 - Previous Year Questions (Set 3 Solved) / Solved Paper / Board Exam |
| `Te0y21xVzQc` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2023 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `I3n6vT33JOg` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2022 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `cmaFdTkKzrA` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2021 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `JmiHPKDy2yk` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2020 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `vwTv6rmtcWM` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2019 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `AejK5KCzfiA` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2018 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `YqWMwDDi5uQ` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2017 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `0dyhOloL68I` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2016 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `fePpMMoJnk8` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2015 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `-f-BOeDINzI` | NCERT Science | PYQ - Science | Class 10 Science CBSE 2014 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `gX4qoLg8XJg` | First Flight (Complete Course) | Footprints without Feet (Complete) | English Literature - Class 10 CBSE Previous Year Questions (2016-20) |
| `Tk86w6hp630` | First Flight (Complete Course) | Footprints without Feet (Complete) | English - Magnet Brains Test Paper 1 Solution / Class 10 English |
| `pUyKy41w5_0` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Standard) CBSE 2023 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `Ml9lHnS3j-A` | NCERT Science | Class 10th Previous Year Question Paper Solutions | Class 10 Science CBSE 2024 - Previous Year Questions (Set 3 Solved) / Solved Paper / Board Exam |
| `sU3iZWCRwrU` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2023 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `v9F9eOY533c` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2021 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `ntcWV2yOFX8` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Suktayah - Previous Year Questions / Class 10 Sanskrit |
| `n5X_sQ2zBnU` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Vichitrah Sakshi -  Previous Year Questions (2020) / Class 10 Sanskrit |
| `_0-o8O5aML4` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Class 10 Sanskrit - CBSE Previous Year Question Paper (2020) |
| `n5X_sQ2zBnU` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Vichitrah Sakshi -  Previous Year Questions (2020) / Class 10 Sanskrit |
| `lKVLADcjvs4` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Subhashitani -  Previous Year Questions (2020) / Class 10 Sanskrit |
| `ntcWV2yOFX8` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Suktayah - Previous Year Questions / Class 10 Sanskrit |
| `vz3vRJPEdAo` | Shemushi Part 2 (Complete) | Class 10th Previous Year Question Paper Solutions | Sauhardam Prakrite Shobha -  Previous Year Questions (2020) / Class 10 Sanskrit |
| `OXOjxshqU7A` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2021 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `Qq6fSF5suv8` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2015 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `C7zQ6Zd7ZQU` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2016 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `sU3iZWCRwrU` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2023 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `o62GVrrJZqE` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2018 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `qWnHGF4v98Y` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2022 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `4RIPRBTt5wo` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2020 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `kCEwuwjTo5s` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2017 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `NHmAYlSKLH8` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2014 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `uZ4a31UXpCc` | PYQ - English | Class 10th Previous Year Question Paper Solutions | Class 10 English CBSE 2019 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `gX4qoLg8XJg` | First Flight (Complete Course) | Class 10th Previous Year Question Paper Solutions | English Literature - Class 10 CBSE Previous Year Questions (2016-20) |
| `li5So7xqYN8` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Standard) CBSE 2024 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `b9eLr3bUV7w` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Basic) CBSE 2024 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `li5So7xqYN8` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Standard) CBSE 2024 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `8YTUzZC0r48` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Basic) CBSE 2023 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `v9F9eOY533c` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2021 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `zBp84MeVgsM` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Standard) CBSE 2022 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `pUyKy41w5_0` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths (Standard) CBSE 2023 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `RzLAawBrglQ` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2020 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `jIlXXAghN0U` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2017 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `DzLViff59IM` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2019 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `r1-6zDzBfu4` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2016 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `Gz2ZNuC81xc` | PYQ - Mathematics Chapterwise | Class 10th Previous Year Question Paper Solutions | Real Numbers - Previous Year Questions (2011-2021) Class 10 Maths / Class 10 Maths Chapter 1 |
| `Wg4emST2Fe0` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2018 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `RTxjVaqob7U` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2015 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `nXF8cJmQHMo` | PYQ - Mathematics Chapterwise | Class 10th Previous Year Question Paper Solutions | Introduction To Trigonometry - Previous Year Questions (2013-2021) Part 1 / Class 10 Maths Chapter 8 |
| `Ml9lHnS3j-A` | NCERT Science | Class 10th Previous Year Question Paper Solutions | Class 10 Science CBSE 2024 - Previous Year Questions (Set 3 Solved) / Solved Paper / Board Exam |
| `cmaFdTkKzrA` | NCERT Science | Class 10th Previous Year Question Paper Solutions | Class 10 Science CBSE 2021 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `OYbIcvppGvc` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths CBSE 2014 - Previous Year Questions (Set 1 Solved) / Solved Paper / Board Exam |
| `TaKukays7I8` | PYQ - Mathematics Chapterwise | Class 10th Previous Year Question Paper Solutions | Pair of Linear Equations in Two Variables  - PYQs (2010 - 2021) / Class 10 Maths Chapter 3 |
| `SVg-XnRNn5k` | PYQ - Mathematics | Class 10th Previous Year Question Paper Solutions | Class 10 Maths - Term II (Basic) CBSE 2022 - Previous Year Questions (Set 1 Solved) / Board Exam |
| `q9u0jkGRlcE` | PYQ - Hindi (Course A & B) | Class 10th Previous Year Question Paper Solutions | Hindi Previous Year Paper Solutions 2022 / Class 10 Hindi (Course B) |
| `Tba8GgIWWWo` | PYQ - Hindi (Course A & B) | Class 10th Previous Year Question Paper Solutions | Hindi Previous Year Paper Solutions 2016 / Class 10 Hindi (Course B) |
| `2ghIlH1p2OA` | PYQ - Hindi (Course A & B) | Class 10th Previous Year Question Paper Solutions | Hindi Previous Year Paper Solutions 2020 / Class 10 Hindi (Course B) |
| `e1OYW-pviiU` | PYQ - Hindi (Course A & B) | Class 10th Previous Year Question Paper Solutions | Hindi Previous Year Paper Solutions 2018 / Class 10 Hindi (Course B) |

## Sample Previous-Edition Archived Videos (First 40 of 705)

| YouTube ID | Class | Title |
|---|---:|---|
| `GwX_b9fjIbk` | 9 | Gravitation Full Chapter Class 9/ Score 95+ |
| `OEYUCvxKGFM` | 9 | Mixtures - Is Matter Around Us Pure2 |
| `7kbS_jSsWZA` | 9 | Important Questions on Mixtures and Compounds2 |
| `qHIzN0gAsJk` | 9 | Solutions - Is Matter Around Us Pure2 |
| `jVYEZxdGxZM` | 9 | Concentration of Solution - Is Matter Around Us Pure2 |
| `X46Nfr0PJ1I` | 9 | Saturated and Unsaturated Solutions - Is Matter Around Us Pure2 / CBSE 2025 |
| `LtQXPtdTN0w` | 9 | Colloids - Is Matter Around Us Pure2 |
| `oWlhUILbyyc` | 9 | Suspensions - Is Matter Around Us Pure2 |
| `dvLpXDaWacU` | 9 | Is Matter Around Us Pure - NCERT Solutions2 |
| `wgZeU05Y9I4` | 9 | Is Matter Around Us Pure - NCERT Intext Questions and Example2 / CBSE 2025 |
| `qrU7V5yYdB0` | 9 | Is Matter Around Us Pure - Assertion and Reason Based Questions2 / CBSE 2025 |
| `AnTeitMC71M` | 9 | Is Matter Around Us Pure - Multiple Choice Questions2 |
| `lcAG76SUIJA` | 9 | Is Matter Around Us Pure - Most Important Questions2 |
| `kf0zPkIWnzg` | 9 | Is Matter Around Us Pure - Quick Revision2 |
| `c9dOAL02yhU` | 9 | Atoms and Molecules - Chapter Overview3 |
| `FbmxHg-icJw` | 9 | Laws of Chemical Combination & Law of Conservation of Mass3 |
| `RfkzUA0i7s4` | 9 | Dalton's Atomic Theory - Atoms and Molecules3 |
| `ewhW92Ru1uQ` | 9 | Atoms and Atomic Mass of the Element - Atoms and Molecules3 |
| `elACpvoKP38` | 9 | Ions - Atoms and Molecules3 |
| `85Zn2_rn6rU` | 9 | Ionic Compounds - Atoms and Molecules3 |
| `99uqPjAimjY` | 9 | Chemical Formula - Atoms and Molecules3 |
| `HIUnHqmF8w8` | 9 | Valency of Ions - Atoms and Molecules3 |
| `oBPzRS_3yMo` | 9 | Atoms and Molecules - NCERT Solutions3 |
| `O4AYgsxGY2U` | 9 | Atoms & Molecules - Assertion & Reason Based Questions3 |
| `tvIEKb1NKSI` | 9 | Atoms and Molecules - Multiple Choice Questions3 |
| `sk1IuwPx26Y` | 9 | Atoms and Molecules - One Shot Revision3 |
| `TM_kc_36YUg` | 9 | Atoms and Molecules - Quick Revision3 |
| `W9DWCTq7S90` | 9 | Discovery of Electron - Structure of the Atom4 |
| `J8d6sHoCfu0` | 9 | Discovery of Proton - Structure of the Atom4 |
| `N8GMDjWf5Dg` | 9 | Discovery of Neutron - Structure of the Atom4 |
| `1ZxcuXXQnlQ` | 9 | Thomson's Model of the Atom - Structure of the Atom4 |
| `kF-xdU5AYB0` | 9 | Rutherford Model of the Atom - Structure of the Atom4 |
| `Gg-9genM-K8` | 9 | Atomic Number - Structure of the Atom4 |
| `NjdPxyS8aSo` | 9 | Mass Number - Structure of the Atom4 |
| `1qmLXBNpBZQ` | 9 | Valence Electrons - Structure of the Atom4 |
| `ag1PznfLZsE` | 9 | Electrovalency and Covalency - Structure of the Atom4 |
| `5S4Iij7RCpQ` | 9 | Radioactive Isotopes - Structure of the Atom4 |
| `5fMCdhB2qC8` | 9 | Isobars - Structure of the Atom4 |
| `ftzCQs19wSE` | 9 | Structure of the Atom - NCERT Solutions (Part 1)4 |
| `jpb1f5UeMJg` | 9 | Structure of the Atom - NCERT Solutions (Part 2)4 |

## Sample Unmatched / Promo Videos (First 40 of 285)

| YouTube ID | Class | Title | Reason |
|---|---:|---|---|
| `x4cit7cIRGg` | 6 | Map Work - Union Territories of India / Class 6 Social Science / CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-6 |
| `m6pv9n4ogo0` | 6 | Map Work - The Continents and Oceans of the World / Class 6 Social Science / CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-6 |
| `cnNFxAWvc_0` | 6 | Map Work - States of India With Their Capital (Part 3) / Class 6 Social Science / CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-6 |
| `_Sn7FBeDmgY` | 6 | Map Work - States of India With Their Capital (Part 1) / Class 6 Social Science / CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-6 |
| `xwjapJEoXxE` | 6 | Map Work - States of India With Their Capital (Part 2) / Class 6 Social Science / CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-6 |
| `2eeZyYrFMmo` | 7 | Simplification of Algebraic Expressions - Expressions Using Letter & Number / Class 7 Maths Part 1 | Could not unambiguously verify exact chapter inside MATH-7 |
| `xVxjhGGNaKM` | 7 | Additional Study - Translation (Introduction to Vowels and Consonants) / Class 7th Sanskrit / Cha... | Could not unambiguously verify exact chapter inside SKT-7 |
| `Mn-XMey-YOc` | 7 | Kreedam vayam shlokantyakshareem - Translation / Class 7 Sanskrit Ch | Could not unambiguously verify exact chapter inside SKT-7 |
| `m6VMeIN_L0g` | 7 | Pick Patterns and Reveal Relationships - Expressions Using Letter & Numbers / Class 7 Maths Part 1 | Could not unambiguously verify exact chapter inside MATH-7 |
| `9up3kOmWHLQ` | 8 | This is a revered patriot, a friend of the cowherds, a great-minded man - translation / Class 8 S... | Could not unambiguously verify exact chapter inside SKT-8 |
| `8vRCZSnwXt8` | 8 | (क) परिशिष्‍टम् १ - व्याकरणम् - अनुवाद / Class 8 Sanskrit / CBSE 2026-27 | Could not unambiguously verify exact chapter inside SKT-8 |
| `d0fBsvpvOk8` | 9 | (Ka) Parishishtam 1 – Anvayah - अनुवाद / Class 9 Sanskrit / CBSE | Could not unambiguously verify exact chapter inside SKT-9 |
| `ah5H6tksAm4` | 9 | Explicit & Recursive Rule for a Sequence - Exploring Sequences & Progressions / Class 9 Maths Part 1 | Could not unambiguously verify exact chapter inside MATH-9 |
| `-X6wOQslJo0` | 9 | Geometric Progressions,Fun with Fractals - Exploring Sequences & Progressions / Class 9 Maths Part 1 | Could not unambiguously verify exact chapter inside MATH-9 |
| `Io5uByONgK0` | 9 | Bronze Age Civilisations Outside India / Class 9th Social Science (Part 1) / CBSE | Could not unambiguously verify exact chapter inside SST-9 |
| `yxwVFHmg0Iw` | 9 | Appendix 4 – Shabdroopani (Word Forms) - Translation / Class 9 Sanskrit / CBSE | Could not unambiguously verify exact chapter inside SKT-9 |
| `CVakhA4OFR4` | 9 | Parishishtam 5 - Dhaturupani (Verb Forms) - Translation / Class 9th Sanskrit / CBSE | Could not unambiguously verify exact chapter inside SKT-9 |
| `li-D_Lgd0xU` | 9 | (ख) Parishishtam 2 – Samaasah - अनुवाद / Class 9 Sanskrit / CBSE | Could not unambiguously verify exact chapter inside SKT-9 |
| `k15DQgvCdIM` | 9 | Parishishtam 3 - Vaachyam - अनुवाद / Class 9 Sanskrit / CBSE | Could not unambiguously verify exact chapter inside SKT-9 |
| `hjg3RF3AcWs` | 10 | Class 10 Physics Chapter 13 / Daily Practice Questions (Part 1) | Could not unambiguously verify exact chapter inside SCI-10 |
| `OI7oV2HMqRU` | 10 | Class 10 Physics Chapter 13 / NCERT Exercise Solutions | Could not unambiguously verify exact chapter inside SCI-10 |
| `l5dQ9K9kCAM` | 10 | Class 10 Physics Chapter 13 / Force on a Current Carrying Conductor in a Magnetic Field | Could not unambiguously verify exact chapter inside SCI-10 |
| `USE7DqPQpjg` | 10 | Class 10 Physics Chapter 13 / Magnetic Field Due to a Current in a Solenoid | Could not unambiguously verify exact chapter inside SCI-10 |
| `lNIIclLEAoY` | 10 | Class 10 Physics Chapter 13 / Magnetic Field Due To A Current Through A Circular Loop | Could not unambiguously verify exact chapter inside SCI-10 |
| `GSE5OyHfR0Q` | 10 | Class 10 Physics Chapter 13 / Magnetic Field Due to a Current Through a Straight Conductor | Could not unambiguously verify exact chapter inside SCI-10 |
| `m1ZpJMXEU44` | 10 | Class 10 Physics Chapter 13 / Magnetic Field & Magnetic Field Lines | Could not unambiguously verify exact chapter inside SCI-10 |
| `pkEVLmsNZt0` | 10 | Class 10 Physics Ch 12 / Factors on Which the Resistance of a Conductor Depend (Part 2) | Could not unambiguously verify exact chapter inside SCI-10 |
| `tiSJnIQHPBw` | 10 | Class 10 Physics Chapter 13 /  Electric Generator (Part 2) | Could not unambiguously verify exact chapter inside SCI-10 |
| `1kK3xoEZw2A` | 10 | Magnet Brains Sample Paper Solution for Board Exam / Class 10 Science (Paper 10) / CBSE 2024-25 | Could not unambiguously verify exact chapter inside SCI-10 |
| `6k2mBAQ4Ljc` | 10 | Magnet Brains Sample Paper Solution for Board Exam / Class 10 Science (Paper 9) / CBSE 2024-25 | Could not unambiguously verify exact chapter inside SCI-10 |
| `vl-Q4PoJ4zY` | 10 | Class 10 Physics Sample Practice Paper / Class 10 Physics Practice Questions Physics | Could not unambiguously verify exact chapter inside SCI-10 |
| `R8R42zuUkzA` | 10 | Class 10 Physics Sample Practice Paper - Physics Practice Questions / Class 10  Physics | Could not unambiguously verify exact chapter inside SCI-10 |
| `diROxxtMTr4` | 10 | Carbon & its Compounds- One Shot Revision / Class 10 Chemistry Chapter 4 | Could not unambiguously verify exact chapter inside SCI-10 |
| `rVr8SKjwxaI` | 10 | Characteristic Properties of Acids / Class 10 Chemistry Chapter 2 (LIVE) | Could not unambiguously verify exact chapter inside SCI-10 |
| `PH_uu5HDD8o` | 10 | Organic & Inorganic Acids, What Do All Acids Have in Common? / Class 10 Chemistry (LIVE) | Could not unambiguously verify exact chapter inside SCI-10 |
| `gWzPyYcqbNg` | 10 | Salts - Plaster of Paris & NCERT Revision / Class 10 Chemistry Chapter 2 (LIVE) | Could not unambiguously verify exact chapter inside SCI-10 |
| `HcAfZy5kdRU` | 10 | Reflex, Involuntary and Voluntary Actions / Class 10 Biology Chapter 7 | Could not unambiguously verify exact chapter inside SCI-10 |
| `3Ls5IVCaaDs` | 10 | Endocrine Glands: Pancreas, Thymus Gland and Pineal Gland / Class 10 Biology Chapter 7 | Could not unambiguously verify exact chapter inside SCI-10 |
| `WblLxe4NAqo` | 10 | Soil Erosion and Soil Conservation - Resources & Development / Class 10 Geography Ch 1 /CBSE 2025-26 | Could not unambiguously verify exact chapter inside SST-10 |
| `QjemSiibxGY` | 10 | Magnet Brains Sample Paper Solution for Board Exam / Class 10 Science (Paper 8) / CBSE 2024-25 | Could not unambiguously verify exact chapter inside SCI-10 |