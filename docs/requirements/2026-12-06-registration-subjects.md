# Registration marker and application metadata subjects

## Goal

Separate the registration marker's creation timestamp from the vocabulary and application metadata recorded in `registration.ttl`.

## Proposed RDF shape

- Keep `dcterms:created` on the registration marker subject (`<>`).
- Put `dcterms:conformsTo` and `owl:versionInfo` for the vocabulary on the application IRI `https://solidperiodtracker.github.io/`.
- Put the package-derived application version on that same application IRI with `schema:softwareVersion`, so the two version meanings remain distinct.

## Scope

- Update registration TTL generation and readback verification.
- Add the Schema.org namespace to the shared JS/TS prefixes.
- Update focused tests, `AGENTS.md`, and the earlier registration-version requirement to reflect the approved subject/predicate arrangement.
- Do not migrate or rewrite existing markers.

## Verification

- Run focused Pod tests, the full suite, lint, build, and `git diff --check`.
- Tests use fakes; no live Pod integration.

## Approval

Approved by the user before implementation.

## Result

The registration marker now carries only `dcterms:created`. The application IRI `https://solidperiodtracker.github.io/` carries the vocabulary conformance URL, vocabulary version, and package-derived application version using `schema:softwareVersion`. Existing markers remain untouched.

## Verification results

- `npx tsx --test tests/pod.test.ts`: 29 passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported its large-chunk advisory.
- `npm test`: 67 passed, 2 failed in `tests/site.test.ts` (Predict page session-error markup and registration-page navigation). These are the same unrelated failures observed before this change.
- `git diff --check`: passed.
- No live Pod integration was performed; Pod behavior was verified with test fakes.
