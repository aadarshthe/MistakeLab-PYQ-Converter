# MistakeLab PYQ Converter
**Convert. Verify. Practise.**

A standalone, local-first PDF preparation tool for MistakeLab V63.1. It does not connect to Supabase, authenticate, alter your existing website or app, or write to their repositories. It does not contain the supplied private PYQ documents.

## Run locally (recommended)
1. Extract the ZIP. Open the extracted folder in VS Code.
2. Open **Terminal → New Terminal** and run: python3 -m http.server 8000
3. Visit **http://localhost:8000** in Chrome, Safari or Edge. Do not simply double-click index.html: ES modules and PDF workers require HTTP/HTTPS.
4. Choose Question paper and Solution paper, enter the subject and expected count, and click **Extract & match**.
5. Compare original PDF pages with the editable questions. Use the **Needs review** and **Incomplete** filters. Check the expected total and ignored pages. Mark reviewed records, then check the source-confirmation box.
6. Click **Generate validated files** (the converter runs the copied V63.1 parser on its output).
7. Download **PYQ_Questions.pdf** and **PYQ_Solutions.pdf**. In MistakeLab, select PYQ test, upload the two files, set the correct expected count and choose Automatic or single-column extraction. Review the preview before saving the test.
8. If an import is rejected by the live app, use the provided question/solution TXT files with MistakeLab's text-to-quiz import, or return to review, correct the data and regenerate. Never overwrite your test library.

For the sample, expected count is 33. The direct converted bundle is source-backed and parser-tested, with two 2026 answer-status flags to review. The converter itself requires user approval before validated export. PYQ_Backup.json can be restored in the converter; re-select the exact two source PDFs to view source pages.

## Optional GitHub Pages
Create a **new** repository (e.g., MistakeLab-PYQ-Converter). Upload the extracted files and folders at the repository root, including .nojekyll, not the ZIP itself. In Settings → Pages, choose Deploy from a branch → main → / (root), then Save. The static site requires no build, APIs, Supabase configuration, or secrets. Do not upload the supplied or converted exam materials into the public source repository.
The local server method works without internet once all bundled files are downloaded. A hosted copy is not guaranteed to reload offline; no service worker is included.

## Matching and validation
- PDF.js positional reading order, page zones for the supplied presentation format, numbered text and two-column layouts.
- Slide header recognition omits supplementary slides. A known table layout is reconstructed as labelled rows. For other table/slide layouts, verify the extracted order manually.
- Solution candidates use numbers, year, text-token overlap, option order and topic where available. Unclear matches are left without a key; key-only matches are flagged.
- Source page links, editable fields, duplicate/absence checks, count confirmation, per-record user review, automatic draft text saving and JSON backup.
- Structural completion does not establish that an answer is correct in the real world.
- Questions with images are flagged where detected; visual source pages can be viewed, but figures are not embedded in the normalized PDFs. If a visual is essential, do not import the text-only version without a satisfactory manual solution.
- The original deck contains source topics, not separately specified subtopics; these are left unclassified rather than invented.

## Runtime
All libraries, PDF worker, fonts, and English OCR assets are bundled locally. The code does not upload documents or call an AI service; the CSP restricts network requests to same origin. A hosted web server serves static assets, not PDF contents. LocalStorage retains edited text; original PDFs stay in memory, so download backups regularly. Clear via Reset converter. Browser local data is not encrypted; use a trusted device.
Optional OCR is English-only and runs locally; all OCR text requires manual verification. Hindi/complex script text can be kept in JSON, but searchable PDF export is blocked when shaping or glyphs are unsupported. Large PDFs are processed page by page; limit: 100 MB per file and 300 questions per test. Cancellation is cooperative, not instantaneous during every library operation.

## Project structure
- index.html, styles.css, app.mjs: responsive workflow and review controls.
- parser.mjs: positional extraction, matching and validation.
- pdf-export.mjs: embedded-font searchable A4 PDF and ZIP output.
- compat.mjs: isolated read-only copy of V63.1 parser functions and minimal environment stubs (no real persistence).
- qa-core.mjs: round-trip comparison against original parser.
- vendor/, assets/: bundled dependencies, worker, fonts, OCR assets and licenses.
- tests/: tests; QA_REPORT.md: measured results and remaining verification.

## Repeatable tests
Run **node --test tests/core.test.mjs** for dependency-free core tests.

Optional integration test in Node (not a runtime dependency): if needed, install **npm install --no-save pdfjs-dist@5.6.205** in the extracted folder. Run **node tests/pdf-integration.mjs "/path/to/questions.pdf" "/path/to/solutions.pdf"** with the Saarthi source pair. The test uses the vendored V63.1 PDF.js library; the legacy dev dependency supplies Node-only polyfills. With no arguments it runs the 100-record synthetic PDF round trip.

## Release status
Core tests and actual V63.1 parser round-trip tests passed. Full interactive browser QA, phone QA, local OCR operation and authenticated end-to-end import in the deployed MistakeLab UI remain pending. No deployment was performed. Review QA_REPORT.md for measured evidence and caveats before relying on unfamiliar formats.
