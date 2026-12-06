# Vocabulary and Period Tracker path source of truth

## Goal

Use the vocabulary module as the source for its canonical URL, version, and the Pod path of the Period Tracker container. Keep vocabulary identifiers and the app container path as independent values.

## Scope

- Keep `src/shared/solid/pod.ts` and its current name.
- Export `VOCABULARY_URL` and `VOCABULARY_VERSION` from `src/data/SolidPeriodTrackerVocabulary.js`, with a declaration file for TypeScript consumers.
- Export the Period Tracker Pod container path from that module as a separate constant; do not derive it from or conflate it with the vocabulary URL/base.
- Use the vocabulary exports for registration metadata and the container-path export for tracker-container discovery/creation instead of duplicating these values in application code.
- Keep Turtle documents static; add test assertions that their ontology URL, version, and example vocabulary prefix match the JavaScript exports.
- Update `AGENTS.md` and directly related requirement docs with the source-of-truth rule while retaining `pod.ts`.

## Behavior to preserve

- Keep the exact Pod path `<storage>/apps/PeriodTracker/` and `registration.ttl` marker behavior.
- Preserve the existing RDF vocabulary content, conditional writes, readback verification, and session guards.
- Do not use the test consistency assertions as substitutes for the runtime constants: production code must import the vocabulary module.
- Preserve the distinction between the vocabulary URL/version and the Pod container path; they identify different resources.

## Verification

- Run focused Pod tests, the full test suite, lint, build, and `git diff --check`.
- Search application code for duplicate canonical vocabulary URLs/versions and tracker path literals after extraction.

## Approval

Approved by the user before implementation.

## Result

Implemented the independent vocabulary and container-path exports, updated Pod registration/discovery and consistency tests, and retained `src/shared/solid/pod.ts`.

## Verification results

- `npx tsx --test tests/pod.test.ts`: 28 passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported its existing large-chunk advisory.
- `npm test`: 66 passed, 2 failed in `tests/site.test.ts` (Predict page session-error markup and registration-page navigation). These are the same unrelated failures observed before this change.
- `git diff --check`: passed.
- No live Solid Pod integration was performed; Pod behavior was verified with the existing test fakes.
