# Pod registration: implementation plan

**Status:** Approved by the user and implemented with the decisions below.

**Goal:** Let a signed-in user register from Get started with informed consent, create a dedicated Solid Pod location, and verify authenticated read/write access.

**Architecture:** Keep SolidOS authentication and RDF storage. Add an accessible registration dialog and a small registration feature using the existing authenticated Solid session and Pod discovery. Do not introduce a separate application database.

**Tech stack:** Existing TypeScript, HTML, CSS, rdflib, SolidOS, Node test runner, and Vite. No new dependencies are planned.

## Decisions

1. **Newsletter:** Defer the checkbox until a real subscription service is available. Do not show a checkbox that falsely implies subscription.
2. **Storage path:** The user confirmed the app has not been used and there is no old path to migrate. Always use `<storage>/app/periodTracker/`, with a lowercase `p`. Never silently overwrite or delete existing data.
3. **Storage selection:** A WebID can advertise multiple `space:storage` values. If that occurs, ask the user to select a storage location rather than silently choosing one.

## Dialog and profile

- Replace the logged-in Register link with a button opening a native, accessible modal dialog; retain keyboard, focus, cancel, and error handling. Do not open it for a logged-out user.
- Load the authenticated WebID profile with the existing authenticated Solid session. Read the WebID subject's `vcard:nickname`, preferring a usable value over `vcard:fn`; if neither is present, display a neutral welcome without inventing a name. Never insert profile values as HTML.
- Display: "We need to create a folder in your Pod where all the data is created and read from."
- Require an unchecked-by-default consent checkbox for this application's read/write access to PeriodTracker data. Refuse registration until consent is checked; consent is not itself a Solid permission grant.
- Defer email extraction and newsletter opt-in with the newsletter integration. Do not collect an email until there is an actual subscription service.
- Recheck the active session and identity before writes; handle profile loading errors, logout, session changes, and duplicate clicks visibly and safely.

## Pod registration

- Reuse and extend existing `space:storage` profile discovery, keeping RDF statements scoped to the authoritative WebID profile. Validate storage URLs, and distinguish missing/inaccessible storage from an absent container.
- For registration, ensure `<storage>/app/` and `<storage>/app/periodTracker/` exist as Solid containers. Reuse existing containers; create only missing ones via authenticated Solid requests. Handle races and permission errors without treating access denial as absence.
- Create an RDF Turtle metadata/test resource with a unique filename inside the tracker container, using a conditional write and standard RDF predicates to link the vocabulary, record its actual ontology version and a UTC creation timestamp. Read the canonical vocabulary URL and version from `src/data/SolidPeriodTrackerVocabulary.js`; keep the Turtle source static and verify its metadata against those exports. Never overwrite an existing resource; retries may leave additional test resources, including after a partial failure.
- Read back and verify the newly created metadata using the authenticated session; report read/write failures explicitly. This verifies the current session's effective access, not all ACL/ACP policies or access by other principals. Do not change Pod permissions or claim that checking consent grants them.
- Make retries safe after partial creation or concurrent registration; do not delete resources on failure. Show meaningful progress, success, and actionable errors.
- Keep the home-page Pod discovery and redirect behavior consistent with the new path; preserve the ability to navigate Home.

## Likely files

- `src/registration/index.html` and `src/shared/app.css`: dialog, consent controls, feedback, and responsive styling.
- `src/registration/`: registration interaction and profile/Pod registration logic, following existing feature structure.
- `src/account/pod.ts`, `src/shared/main.ts`, and `src/solid-logic.d.ts`: shared discovery, authenticated client integration, and accurate types as needed.
- `tests/pod.test.ts`, `tests/site.test.ts`, and focused registration tests: behavior and integration checks with fake sessions and Solid HTTP responses only.
- Update directly related documentation, without altering unrelated user edits.

## Tests and verification

1. Write failing focused tests before implementation, then run them while building each part.
2. Unit-test nickname/name fallback, consent requirements, multiple or missing storage locations, and session changes.
3. Use fake Solid services for integration tests covering new and existing containers, correct RDF metadata and UTC timestamp, authenticated write/readback, permission failures, race/retry safety, duplicate submits, and no overwrite. Assert no writes without consent.
4. Test accessible dialog behavior, visible errors, and preservation of Home navigation; check desktop and mobile if browser access is available.
5. Run the focused tests, `npm test`, `npm run build`, `npm run lint`, and `git diff --check`. Report failures and anything not verified. Do not use a live third-party API or real personal data in tests.

## Approval

Approved by the user with the newsletter deferred and the lowercase `app/periodTracker/` path. Retain this document because the work changes the Pod data schema and spans more than three files.

## Verification results

- The new profile/registration tests initially failed because registration did not exist. The new path discovery test also failed before discovery was updated. A later test exposed that reusing existing metadata could not verify write permission; registration now conditionally creates and reads back a uniquely named test resource on every attempt.
- `npx tsx --test tests/pod.test.ts tests/site.test.ts`: all 28 focused tests passed before the final additional race test and session-event adjustment.
- `npm test`: all 41 tests passed. The Pod tests cover nickname and full-name fallback, missing names and storage, multiple advertised storage locations, consent, duplicate submission, session changes, inaccessible resources, existing containers, conditional writes, retries, concurrent container creation, metadata readback, and failed write access.
- `npm run build`, `npm run lint`, and `git diff --check`: passed. Vite reports a shared-bundle size warning.
- Updated the stale Get started wording assertion to match the existing user-edited copy without changing that copy.
- Tests use fake sessions and Solid responses. Real Solid-provider compatibility, browser appearance, keyboard behavior, and live authentication were not verified; local browser access was previously blocked by network policy. Effective access is verified for the current authenticated session only, not for other principals or the full ACL/ACP policy.

## Container path change (approved)

- Change registration to create and use `<storage>/apps/periodtracker/`, including the existing metadata read/write verification.
- Change Pod discovery to look for the same path, retaining its current handling of permissions, sessions, and multiple storage locations.
- The previous plan assumed no legacy data. The user approved leaving any existing `<storage>/app/periodTracker/` resources untouched, without migration or treating them as registered at the new location.
- Keep the vocabulary's existing canonical URL and RDF identifiers unchanged: they identify the vocabulary, not the user's storage container.
- The earlier path instructions above are historical; this decision was later superseded by the capitalization change below.
- First add failing fake-Pod tests for creation and discovery at the exact new path and for ignoring the old path. Then update the implementation and existing path-specific tests; cover reuse of existing new-path containers and permission failures.
- Run `npx tsx --test tests/pod.test.ts`, `npm test`, `npm run build`, `npm run lint`, and `git diff --check`. Do not contact a live Pod in tests.

## Capitalization change (approved)

- Use `<storage>/apps/PeriodTracker/` for both registration and Pod discovery; preserve the vocabulary URL and existing RDF metadata behavior.
- The user approved leaving existing lowercase `<storage>/apps/periodtracker/` and earlier containers untouched, without migration or treating them as the new container.
- The current storage path is `<storage>/apps/PeriodTracker/`; earlier decisions are retained as history.
- First update fake-Pod tests to fail for the new exact path and to cover old paths, reuse, and metadata location. Then update registration and discovery.
- Run the focused Pod tests, the full test suite, build, lint, and `git diff --check`. Do not use a live Pod in tests.

## Get started navigation visibility (approved)

- Hide only the Get started navigation item when a signed-in user has the tracker container and readable `registration.ttl`. Leave other Get started links and the existing redirects unchanged.
- Reuse authenticated registration discovery on every page, including restored and changed sessions. Keep the menu item hidden while the session or registration is being checked, so it does not flash for registered users.
- Show the item for signed-out users and signed-in users without the registration marker. On a check error, keep it hidden and display the existing storage error rather than assuming a registration state.
- Update visibility when registration succeeds, logout occurs, or the identity changes; ignore results from stale checks.
- Add focused fake-Pod tests for registered, unregistered, signed-out, failure, and session-change cases, plus coverage for visibility after registration. Test the shared navigation wiring without changing unrelated page content.
- Run the focused tests, the full suite, build, lint, and `git diff --check`. Do not use a live Pod in tests.

## Registered-only pages (approved)

- Hide the Period data and Mood navigation items until the current session is confirmed signed in and the tracker container and `registration.ttl` are readable. A later approved change also gates Predict for signed-in users without registration; Home and signed-out Predict behavior remain unchanged.
- Gate Period data and Mood content by the same registration check, including direct visits and subsequent logout or identity changes. For Predict, hide its navigation and page for signed-in unregistered users; keep it hidden while checking so it cannot flash.
- Redirect signed-out or unregistered direct visitors to Period data or Mood to Get started. For Predict, redirect authenticated users only after registration is confirmed missing; preserve its existing signed-out redirect behavior. On storage-check failure, keep gated content hidden and show the existing error instead of redirecting.
- Reuse the existing authenticated discovery and stale-check protection; do not make a separate registration request for each menu item. Preserve existing login and registration redirects.
- This is a client-side UI gate, not a replacement for Solid Pod access controls.
- Add focused fake-Pod tests first for signed-out, registered, unregistered, inaccessible-marker, logout, identity-change and stale-check cases, as well as both direct pages and navigation items.
- Run the focused tests, the full suite, build, lint, and `git diff --check`. Do not use a live Pod in tests.

## Home visibility for registered users (approved)

- Hide the Home navigation item for signed-in users with a readable registration marker. Keep it available for signed-out users and signed-in users without a marker.
- Treat the landing page (`/`) and the separate Welcome home page (`/home/`) as Home pages. Keep their content hidden while the session and registration are checked, and redirect registered visitors to Predict; show them to unregistered visitors.
- Keep error messages visible and do not redirect on session or Pod-check failures. Reuse existing authenticated discovery and stale-session protection.
- Keep the brand link unchanged; registered users following it will be redirected to Predict.
- First add fake-Pod tests for registered, unregistered, signed-out, inaccessible-marker, logout, and identity-change cases, plus page and menu gating. Preserve the existing registration and Predict navigation behavior.
- Run the focused tests, full suite, build, lint, and `git diff --check`. Do not use a live Pod in tests.

## Registration marker and redirects (approved)

- Use the exact resource `<storage>/apps/PeriodTracker/registration.ttl` instead of a UUID-based filename, keeping the RDF vocabulary, version, UTC timestamp, authenticated requests, and readback verification.
- Treat the existence of the readable file in the exact tracker container as registration. On login from any page, redirect registered users to Predict; on Get started, check the restored or changed session and redirect registered users before showing the page's registration content or dialog.
- Keep Get started available to signed-out users and signed-in users whose marker is missing. Preserve Home navigation after login and the existing behavior of closing the dialog after a new successful registration to reach Predict.
- Use authenticated checks and distinguish a missing marker from access or network errors; display errors rather than treating failures as an unregistered state. Prevent stale checks from redirecting after logout or an identity change. Check all advertised storage locations without silently choosing one.
- Continue to create the file conditionally, without overwriting existing data. If a concurrent registration creates the file, verify that it is readable and redirect to Predict rather than overwriting it. Existing files are treated as proof of registration, not proof of current write permission.
- Leave existing UUID-named files untouched; do not migrate or delete them.
- This approved marker replaces the earlier unique-filename design described above; earlier details remain as implementation history.
- Add failing fake-Pod tests first for the exact filename, login and restored-session redirects, direct Get started access, missing and inaccessible markers, session races, concurrent creation, and permission/readback errors. Update the implementation, affected call sites, and directly related tests after approval.
- Run the focused Pod tests, full suite, build, lint, and `git diff --check`; do not contact a live Pod in tests. Retain the earlier plan details as history.
