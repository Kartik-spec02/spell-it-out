# Spell It Out

A browser-only project brief checker. Paste a client request to see details it explicitly mentions, vague wording, and common project decisions that still need confirmation. It creates editable draft text and questions without sending or storing the request.

## Run locally

1. Clone the repository.
2. Open `index.html` in a current browser.

There is no build step, backend, account, or dependency install. The analyzer test suite uses Node.js built-in test tools:

```powershell
node --test test\analyzer.test.js
```

## Features

- Analyze requests up to 2,000 words for deliverables, features, audience, timeline, responsibilities, constraints, definition of done, and budget.
- Use a project template or configure which categories to review. Templates only select categories; they do not add assumed client facts.
- Review Confirmed, Unclear, and Missing findings with the rule explanation and matched evidence.
- Navigate to highlighted evidence in the original request.
- Mark findings resolved or reopen them; decisions appear in the export and print view.
- Start over with confirmation to clear the request, findings, and edited drafts before beginning another review.
- Edit the generated brief, checklist, and prioritized questions; copy them or export a Markdown review.
- Print or save a PDF containing the source, findings, decisions, and current editor contents.
- Use keyboard-operable tabs, buttons, category controls, and evidence highlights, with text labels alongside colour.
- Keep all analysis local to the browser. No request text is uploaded or persisted.

## Technical architecture

The app is plain HTML, CSS, and JavaScript with no runtime dependencies. `analysis.js` contains the rule data and pure analysis function; it is loaded by the browser and exported for Node's built-in test runner. `app.js` connects the analyzer to accessible controls, renders user text through DOM text APIs, and handles export and print. `styles.css` provides the responsive screen layout and print stylesheet.

Analysis uses conservative regular-expression rules. Each confirmed finding links to exact matched words and shows the rule that found them. A match means only that a phrase was detected; users should verify the meaning with the client. The rules can miss equivalent wording they do not recognize and can flag wording that needs human interpretation.

## Tests

`test/corpus.json` contains 12 labeled realistic and negative requests. The test reports true positives, false positives, missed confirmed categories, precision, and recall against the expected categories. Current corpus result: 56 true positives, 0 false positives, and 0 missed confirmations (100% precision and recall on this small corpus). This is a regression baseline, not evidence of accuracy on every kind of request.

Run the tests with:

```powershell
node --test test\analyzer.test.js
```

## Round 3 improvements

1. Broadened phrase coverage, made relative deadlines explicitly unclear, and added a transparent rule/evidence explanation. Expanded the labeled corpus to measure false positives and missed confirmed categories.
2. Added General, Website, Mobile app, Online store, and Brand or design starting templates, plus configurable category checkboxes. Templates select questions only and never invent project facts.
3. Added inline evidence highlighting/navigation, per-finding resolution states, keyboard navigation for tabs, a confirmed Start over action, and a print/PDF handoff that includes the user's current edits and decisions.

## Product roadmap

- Expand the labeled corpus with more project types and wording variants before changing matching rules.
- Improve category-specific template defaults based on user feedback while keeping every category editable.
- Evaluate additional matching approaches against the labeled corpus and retain an understandable evidence trail before adopting them.

## Round 2 and submission notes

The original Round 2 proposals and build report are in `SpellItOut_Round2.pdf`. Update the final product PDF and submission form with the final deployed link, repository, complete feature list, architecture, Round 3 improvements, testing details, roadmap, and the participant's own role/contribution. Confirm the event-window rules and dates independently; this repository cannot verify when work was performed.

## AI-use disclosure

GitHub Copilot (AI assistant) was used substantially to generate and refine this implementation and its documentation. The participant should review and understand the code and disclose the assistance accurately in the event submission.
