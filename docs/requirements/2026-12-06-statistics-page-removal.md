# Remove the statistics page: implementation plan

**Goal:** Remove the unfinished statistics screen completely from the website, navigation, and build.

**Scope:** Remove only the statistics page. Preserve the Predict calendar, other screens, Solid authentication/storage behavior, RDF vocabulary, and future derived-data requirements. Historical plans remain unchanged.

## Changes

1. Delete `src/statistics/index.html`, including the menu-label edit made earlier in this session. This is the only file deletion.
2. Remove the Statistics navigation link from the seven remaining pages:
   - `src/index.html`
   - `src/home/index.html`
   - `src/calendar/index.html`
   - `src/period-data/index.html`
   - `src/mood/index.html`
   - `src/registration/index.html`
   - `src/registration/prototype.html`
3. Remove the statistics build entry from `vite.config.ts`. Use Vite's multi-page mode (`appType: 'mpa'`) so removed page URLs return 404 instead of falling back to the welcome page. Existing valid page URLs remain unchanged; unknown page URLs will also return 404.
4. Update `tests/site.test.ts` for the intentional page removal without skipping or weakening remaining-page tests:
   - Remove statistics from the expected screens, navigation destinations, and page-title list.
   - Assert the statistics source page is absent and remaining pages contain no statistics links.
   - Use the existing local Vite integration test to verify `/statistics`, `/statistics/`, and `/statistics/index.html` return 404 for HTML requests.
5. Update only the statistics-page references in `README.md` to reflect the remaining screens and prototype limitations. Leave unrelated pre-existing calendar documentation issues unchanged.

## Verification

1. Add removal assertions and run the relevant site tests; confirm they fail before implementation.
2. Make the source, configuration, navigation, and documentation changes.
3. Run `node --import tsx --test tests/site.test.ts`, then `npm test`.
4. Run `npm run build`; verify `dist/statistics/index.html` is absent after generation. Do not edit generated output manually.
5. Run `npm run lint` and `git diff --check`.
6. Report results and any unverified browser/production-host behavior. Preserve unrelated user changes.

## Approval

The user approved deletion of `src/statistics/index.html` and the multi-page 404 behavior described above. Implementation is complete. This plan is retained because the change deletes a file, affects architecture/configuration, and touches more than three files.

## Results

- Initial site tests failed for the existing statistics file, remaining menu link, and HTTP 200 response from the removed route.
- `node --import tsx --test tests/site.test.ts`: all 11 tests passed. The feature/navigation tests verify source-file absence and no statistics links on the seven remaining pages.
- The local Vite integration test verifies `/statistics`, `/statistics/`, `/statistics/index.html`, and an unknown HTML route return 404; all remaining page and asset checks pass.
- `npm test`: all 30 tests passed, including calendar predictions and fake Solid account/Pod behavior.
- `npm run build`: passed, including TypeScript checking; the shared-bundle size warning remains.
- `test ! -e dist/statistics/index.html`: passed after generation, confirming the removed screen is absent from the build.
- `npm run lint` and `git diff --check`: passed.
- Browser appearance and production hosting were not verified. Production hosts must not add a welcome-page fallback for removed routes; this is documented in `README.md`.
