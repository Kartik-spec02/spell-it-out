# Spell It Out

A browser-only project brief checker. Paste a project request to see details it explicitly mentions, vague wording, and common project decisions that still need confirmation. It creates editable draft text and client questions without sending or storing the request.

## Run locally

Open `index.html` in a current browser. There is no build step, backend, account, or dependency install.

## Features implemented

- Paste a request (up to 2,000 words) and review it beside the findings.
- Rule-based checks for deliverables, features, audience, timeline, responsibilities, constraints, definition of done, budget, and a set of vague terms.
- Findings labelled Confirmed, Unclear, or Missing; confirmed and unclear findings include the exact matching words from the request.
- Click a finding to select its source text.
- Editable draft brief, checklist, and prioritized questions.
- Copy the brief/checklist or questions, export a Markdown file, and use the browser print dialog.
- Near-black, editorial-style dark theme with bright sky-blue accents, responsive layout, keyboard access, text labels alongside colour, and no server-side processing.

## Technology and implementation

Plain HTML, CSS, and JavaScript. Analysis uses local regular-expression rules and the request text only; there are no external APIs or AI components. User text is written to the page with DOM text APIs rather than interpreted as HTML. No data is persisted.

## Scope notes

This version uses conservative keyword and phrase matching, so it may miss wording outside its rule list. “Confirmed” means a matching phrase was found, not that the statement is complete or agreed; the user should verify the draft with the client. The PRD's plain-text export is implemented as Markdown export, which is also readable as plain text. The print-friendly stylesheet is available through the browser's print action.

## Round 3 improvement proposals

1. Improve the analysis engine with broader phrase coverage and a transparent rule/evidence view, backed by a test corpus measuring false positives and missed gaps.
2. Add reusable project templates and configurable checklist categories so different project types can start from relevant questions without inventing client facts.
3. Add a complete accessible review experience: inline evidence navigation, per-finding user resolution, and a polished print/PDF handoff that preserves the user's edits.

## AI-use disclosure

GitHub Copilot (AI assistant) was used substantially to generate this initial implementation and its documentation. The participant should review and understand the code, make any required changes, and disclose the assistance accurately in the event submission.

## Submission details to complete

Add the public deployment URL, source repository URL, updated project PDF, and the participant's own role and contribution in their own words before submitting. Verify that this work was done within the official event window before claiming it as Round 2 work. Do not claim features or development evidence that have not been independently verified.
