# RDF prefixes extraction plan

## Goal

Centralize namespace prefix IRIs used by JavaScript/TypeScript code in `src/data/prefixes.js` and use those exports at the existing call sites.

## Scope

- Export the used namespaces: `vcard`, `space`, `ldp`, `dcterms`, `owl`, and `xsd`.
- Update `src/registration/registration.ts` and `src/account/pod.ts` to import and compose terms from the shared namespace values.
- Add `src/data/prefixes.d.ts` so strict TypeScript can type-check imports from the JavaScript module without enabling JavaScript project-wide.
- Leave Turtle `@prefix` declarations unchanged; they are RDF syntax and cannot import a JavaScript module.
- Do not change the RDF vocabulary or generated Pod metadata semantics.

## Verification

- Run focused Pod tests, the full test suite, `npm run lint`, `npm run build`, and `git diff --check`.
- Verify that the type declaration matches all named exports and the resulting RDF IRIs remain unchanged.

## Approval

Approved by the user before implementation because this change touches four code files.

## Verification results

- `npx tsx --test tests/pod.test.ts`: all 27 tests passed, including profile discovery and registration RDF metadata.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported the existing large-chunk warning.
- `npm test`: 65 passed and 2 unrelated page assertions failed in `tests/site.test.ts`.
- `git diff --check`: passed.

## Follow-up location

The user approved moving the JavaScript data sources to `src/data` while leaving Turtle files in the repository-level `data/` directory. See `2026-12-06-src-data-location.md` for the move scope and verification.
