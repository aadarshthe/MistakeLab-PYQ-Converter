# MistakeLab PYQ Converter — Software QA report
Date: 26 December 2026
Scope: independent static package, no changes to MistakeLab V63.1 or Supabase.

## Read-only compatibility analysis
Inspected exact V63.1 web source from the archived build. The relevant importer uses PDF.js v4.10.38, PDF text-item transforms to reconstruct lines, automatic text extraction variants (full page / cropped body / separate columns / special Vajiram & Ravi), and parser functions uHeads, uOptions, uQuestions, uSolutions, uDraft, QuestionCount51, plus institute-specific routes. Question boundaries depend on explicit Q-number prefixes or plain numbered question headings. Option markers include lettered parentheses and certain bracket / punctuation variants. uSolutions accepts answer labels on numbered question blocks; reads Subject, Topic and Subtopic after explanation. The original importer supports a separate question paper and solution PDF. We use Q1. then complete question text; options (a) through (d) at their own line starts; a separate solution block beginning Q1., Answer: (x), Explanation:, Subject:, Topic:, Subtopic:. Original year is inserted as an inline prefix. The generated separate solution format is recognized by the actual general parser, without requiring the question/options to be repeated.
The converter includes an isolated copy of the relevant parser functions, without any UI save/auth/cloud functionality. Tests compare full stem, all four options, answer, subject, topic, subtopic, and explanation. Live session not used; no writes to the original project.

## Real-world test
Question source: Eng - Polity - PYQ - Questions - 3 (1).pdf (47 pages).
Solution source: Eng - Polity - PYQ - Solutions - 3.pdf (50 pages).
Both files were processed using the bundled PDF.js. PDF page headers and layout identify the genuine questions, and solutions are matched by source identity/content. Separate PyMuPDF full-text extraction comparison was used for every question and answer; source headers provide year/topic, and rows/cells of Q30/Q31 were compared after removing only deterministic table labels/separators. Whitespace differences were ignored; no external answer key was used.

| Check | Result |
|---|---|
| Source genuine questions | 33/33 |
| Options matched in source order | 132/132 |
| Question texts | 33/33 |
| Answers match solution text | 33/33 |
| Explanations | 33/33 |
| Years and topic headers | 33/33; 13 unique topics |
| Duplicate records | 0 |
| Missing or unmatched answers | 0 |
| Critical structural errors | 0 |
| Skipped pages | 14 question pages; 17 solution pages — non-question slides |
| Q30/Q31 | Three rows each; headers, labels, cell content and row identity retained |
| Pending flags | Q24, Q30 (2026 source answer status) |
| User verification | Not performed; supplied conversion is source-backed, not independently authoritative |

The source footer describes the 2026 answers as from an official key. That is the source's claim, not a claim established by this converter. Both are explicitly marked for answer-status review. There was no separate source subtopic field; the solution outputs identify missing subtopics as unclassified.

## Parser compatibility
The 5-question pilot was tested before the 33-question export. Both used the exact bundled PDF.js and isolated V63.1 parser logic. Complete counts:
| Mode | Pilot | Full | Synthetic load |
|---|---:|---:|---:|
| Single-column variants | 5/5 | 33/33 | 100/100 |
| Automatic layout variants | 5/5 | 33/33 | 100/100 |
| Automatic count inference | 5/5 | 33/33 | 100/100 |

Each passed full stem, option sequence, answer, subject, topic, subtopic and explanation comparisons. The copied parser is the evidence of format compatibility; authenticated testing in the user's live website or installed APK was not performed.
The answer key has 33 entries and matches the generated record keys. The two-PDF import is the recommended path; combined PDF is also provided for study.

## Automated regression and output checks
11/11 core tests passed: 100-question matching with reversed solution order; combined/horizontal options; key-only review; missing answers; duplicate and missing option blocking; conflicting answers; option order mismatch; count confirmation; font/script protection and ZIP header; two-column extraction; multiline spanning pages.
Generated PDF documents were opened using PyMuPDF: all are A4 and have selectable/searchable text. Visual inspection of the first pages and Q30/Q31 confirmed readable layout and no clipping in the sampled pages. ZIP integrity check passed (8 entries, no CRC failures). JS syntax checks passed. A 100-record synthetic PDF round trip passed all three modes.

## Pending tests / limits
- Browser launch unavailable in this environment (Chromium executable missing). Actual drag/drop, review/edit controls, source canvas rendering, downloads, mobile layout, dark theme, password/corrupt file UI, cancel, browser OCR and reset/recovery were implemented but not end-to-end executed.
- OCR is bundled for local English recognition; real OCR fidelity has not been certified. Scanned images and unfamiliar layouts require review. Text-only PDF output does not reproduce essential figures, and complex-script shaping (Hindi) is deliberately blocked rather than producing corrupt PDF text.
- Generic two-column/multiline examples passed synthetic tests; no universal guarantee for arbitrary PDFs. Unrecognized covers/supplementary layouts require manual page accounting and an expected count.
- No live import, no production deployment, no Supabase change, no app modification.
