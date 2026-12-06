# Registration metadata versions

> The initial RDF subject arrangement documented here was superseded by the user-approved follow-up in [2026-12-06-registration-subjects.md](./2026-12-06-registration-subjects.md).

## Goal

Record both the vocabulary version and the application version in newly created `registration.ttl` markers.

## Initial approved representation (superseded)

- Keep the marker's existing `dcterms:conformsTo` and `owl:versionInfo` statements for vocabulary URL/version.
- Add an `owl:versionInfo` statement for `https://SolidPeriodTracker.github.io`, using the application's package version. This keeps the two version values associated with distinct RDF subjects without adding a project-specific predicate.
- Use `package.json` as the application-version source and expose that same value to runtime code through Vite's build-time define, reusing it for the HTML version placeholder.
- Verify both version statements after writing the marker.

## Behavior to preserve

- Do not migrate or rewrite existing markers. An existing marker remains untouched.
- Keep conditional creation, session checks, and readback verification.

## Tests and documentation

- Extend Pod registration tests to assert the vocabulary and application version triples and their readback validation.
- Update `AGENTS.md` with the distinct version-source requirement.

## Verification

- Run the focused Pod tests, full suite, lint, build, and `git diff --check`.
- No live Pod integration is planned; tests use fakes.

## Approval

Approved by the user before implementation.

## Initial result (superseded)

Implemented separate vocabulary and application version statements. The application version comes from `package.json`, is shared by the HTML version replacement and the Vite runtime define, and is verified during registration readback. Existing marker handling remains unchanged.

## Verification results

- `npx tsx --test tests/pod.test.ts`: 29 passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported its large-chunk advisory.
- `npm test`: 67 passed, 2 failed in `tests/site.test.ts` (Predict page session-error markup and registration-page navigation). These are the same unrelated failures observed before this change.
- `git diff --check`: passed.
- No live Pod integration was performed; Pod behavior was verified with test fakes.
