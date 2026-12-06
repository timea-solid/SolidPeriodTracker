# Move JavaScript data sources to `src/data`

## Goal

Keep application source modules under `src/data` while leaving Turtle documents under the repository-level `data/` directory.

## Scope

- Move `data/prefixes.js` and `data/prefixes.d.ts` to `src/data/`.
- Move `data/SolidPeriodTrackerVocabulary.js` to `src/data/` without changing its contents.
- Update the `pod.ts` and `registration.ts` imports.
- Keep the new prefix module under the quote/semicolon lint rules while preventing type-aware TypeScript lint rules from applying to JavaScript. Keep the existing vocabulary JS excluded from lint, as it was before the move.
- Update active references in `AGENTS.md`, `PROJECT_REQUIREMENTS.md`, and the completed RDF-prefixes plan.
- Keep Turtle files under `data/`. Preserve the historical SHA-256 baseline path in `2026-12-04-solidos-restack.md`.

## Verification

- Run focused Pod tests, the full test suite, lint, build, and `git diff --check`.
- Confirm the JavaScript module and its declaration resolve from the new location and that no active references point to the old JS paths.

## Approval

Approved by the user before implementation because this change moves three files and updates multiple imports and documentation files.

## Verification results

- `npx tsx --test tests/pod.test.ts`: all 27 tests passed.
- `npm run lint`: passed, including the JS prefix module's quote and semicolon rules.
- `npm run build`: passed; Vite reported the existing large-chunk warning.
- `npm test`: 65 passed and 2 unrelated page assertions failed in `tests/site.test.ts`.
- `git diff --check`: passed.
- The moved vocabulary module's SHA-256 matches `HEAD:data/SolidPeriodTrackerVocabulary.js`; the historical snapshot record remains unchanged.
