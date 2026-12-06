# Shared Solid service organization

## Goal

Group reusable Pod and WebID operations under `src/shared/solid/`, separating them from account/session and registration UI orchestration.

## Proposed boundaries

- `src/shared/solid/pod.ts`: `TrackerStore`, tracker container/registration checks, and conditional Pod container/marker writes currently in `src/account/pod.ts` and `src/registration/registration.ts`.
- `src/shared/solid/webid.ts`: WebID profile loading, name fallback, storage discovery, URL validation, and deduplication currently in `loadRegistrationProfile`.
- `src/account/registration-observer.ts`: keep `observeRegistration` in the account/UI layer, including session-event handling, visibility, navigation, and stale-session protection.
- Keep other session-only helpers in `src/account/session.ts`.
- Update callers, tests, and `src/solid-logic.d.ts` to import from the new service paths.
- Remove the old `src/account/pod.ts` and `src/registration/registration.ts` modules after their responsibilities and callers are migrated.
- Reuse `solid-logic`'s existing store and session primitives. Do not replace multi-storage discovery with `profile.findStorage`, which returns one storage, or replace guarded writes with an unguarded singleton container helper.
- Update `AGENTS.md` with the approved module boundary.

## Behavior to preserve

- Keep all advertised WebID storage locations available to the registration flow; do not silently select one.
- Preserve the exact case-sensitive `<storage>/apps/PeriodTracker/registration.ttl` path, conditional writes, RDF verification, explicit error behavior, and active-session checks around asynchronous Pod operations.
- Keep UI state changes and redirects in the account/UI observer rather than the shared service modules.

## Verification

- Run the Pod and session test files, the full test suite, lint, build, and `git diff --check`.
- Preserve existing test coverage for multi-storage discovery, inaccessible/missing resources, conditional writes, metadata readback, and stale-session behavior.

## Approval

Approved by the user before implementation because this changes architecture and moves responsibilities across several files.

## Verification results

- `npx tsx --test tests/pod.test.ts tests/session.test.ts`: all 33 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported the existing large-chunk warning.
- `npm test`: 65 passed and 2 previously failing page assertions remained in `tests/site.test.ts`.
- `git diff --check`: passed.
