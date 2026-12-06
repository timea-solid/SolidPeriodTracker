# Calendar cycle preview: implementation plan

**Goal:** Give visitors, signed in or not, a private, temporary cycle calculator beside a single-month calendar, styled like the supplied reference.

**Architecture:** Keep the existing calendar feature and shared Solid account UI. Add calculation helpers to the existing calendar day module. No authentication, RDF vocabulary, data schema, or storage changes.

**Tech stack:** Existing TypeScript, HTML, CSS, Node test runner, and Vite. No new dependencies.

## Behavior and scope

- Show two rounded cards: the input form on the left and one month on the right; stack them on narrow screens.
- Inputs: last period start date, cycle length, and period duration. Start with an empty date, a 28-day cycle, and a 4-day period; numeric inputs remain directly editable.
- Use a button labelled "Predict cyle". On every valid submission, show the calendar month immediately following the entered start month, including December-to-January rollover. Previous/next navigation remains available; the entered period remains visible when navigating back.
- Mark the entered period and future predicted periods red. Each period includes its start date and exactly the entered duration in days. Cycle length measures days between period starts.
- Visually distinguish predictions from the entered period, with a short legend and a note that predictions are estimates, not medical advice.
- Keep previous-month, next-month, and Today navigation. Predictions remain visible while navigating; do not predict periods before the entered start.
- Validate a real start date no later than today, positive whole-number lengths, and a period duration no greater than the cycle length. Show an explicit error without replacing the last valid calendar.
- Keep input changes separate from the displayed calculation until "Predict cyle" is pressed again.
- Use UTC date-only arithmetic, including month/year boundaries and leap days.
- Keep inputs and calculations in page memory only: no Pod reads/writes, browser storage, cookies, or network requests for these values. Reloading clears the calculator.
- Show estimated fertile window, ovulation, and PMS using the approved timing and overlap rules below. Do not add advanced options or a full-cycle toggle.
- Preserve shared navigation, account controls, explicit session errors, footer, and the existing page-title convention. Do not display session status on the calendar page.

## Files

- Modify `src/calendar/index.html`: replace the prototype notice and second month with the input form, calendar card, legend, and privacy/estimate copy.
- Modify `src/calendar/calendar.css`: reference-inspired cards, inputs, month navigation, red date markers, and responsive layout.
- Modify `src/calendar/calendar.ts`: bind the form, show validation errors, render one month, and apply the submitted calculation.
- Modify `src/calendar/days.ts`: pure validation and period-day calculations using UTC.
- Modify `tests/calendar.test.ts`: preserve relevant calendar-grid checks; adapt two-month navigation tests to the intentional single-month behavior and test inputs, submission, and predictions.
- Modify `tests/site.test.ts`: replace the obsolete two-container assertion with the form/single-calendar structure check.
- Leave the existing user edits in `AGENTS.md` and `docs/requirements/PROJECT_REQUIREMENTS.md` untouched.

## Implementation and verification

1. Write focused tests for the new behavior and run `node --import tsx --test tests/calendar.test.ts` to confirm they fail for the expected reasons.
2. Implement the smallest changes in the existing feature files and rerun that test file.
3. Run `npm test`, `npm run build`, and `npm run lint`; report commands and results.
4. Check the running website with synthetic dates: submit, navigate, resubmit, validate errors, reload, and inspect desktop/mobile layout. Leave a local development server available for evaluation if environment permissions allow.

## Edge cases covered by tests

- Inclusive start and exclusive end: exactly the requested number of red days.
- Future recurrence: cycle-length spacing, with no predictions before the start.
- Month/year transitions and leap days.
- Duration equal to cycle length.
- Empty, invalid, or future dates; zero, negative, fractional, or unsafe lengths; duration greater than cycle length.
- Month navigation across a year boundary and Today reset.
- Every valid submission opens the following month, including December-to-January rollover and January 31 to February without skipping a month; covered by the calendar interaction test.
- Editing without submission, replacing a prior calculation, and keeping a prior valid preview after invalid submission.

## Approval

Approved by the user and implemented. This plan is retained here because the change affects more than three files, as required by `AGENTS.md`.

## Verification results

- Initial `node --import tsx --test tests/calendar.test.ts`: failed as expected for the missing calculation and single-month behavior.
- After implementation, the focused calendar tests passed.
- `TZ=America/Los_Angeles node --import tsx --test tests/calendar.test.ts`: all 7 tests passed, including the edge cases listed above and UTC years below 100.
- `npm test`: all 28 tests passed, including existing fake Solid account/Pod tests and local Vite route checks.
- `npm run build`: passed, including TypeScript checking. Vite reports a large shared-bundle warning.
- `npm run lint`: passed.
- `git diff --check`: passed.
- Existing local server listeners were found on port 5173; no server was started or stopped.

Browser verification remains incomplete: the browser tool denied localhost access both before and after the user enabled access. Desktop/mobile appearance, live browser interaction, reload behavior, and a real signed-in session were not visually verified. No live Solid APIs were used in tests.

For manual evaluation, open `/calendar/`, enter the synthetic start date `2026-11-10`, a cycle length of `28`, and duration `4`. Press "Predict cyle": December should open with December 8–11 shown as outlined red predictions. Navigate back to November: November 10–13 should be solid red. Invalid input should display an error without replacing the prior preview.

## Follow-up: wording and number controls

**Scope:** Calendar page only. Approved by the user and implemented; this follow-up changes five existing source/test files plus this plan.

1. Update `src/calendar/index.html` with the requested wording:
   - Intro: "Check your next periods free and safe."
   - Form heading: "Predict your period".
   - First numeric label: "Cycle length"; show "days" beneath both numeric controls.
   - Privacy sentence: "Your inputs are not saved anywhere".
   - Submit button: "Predict cyle", using the exact spelling requested.
2. Remove the calendar's session-status paragraph so neither signed-in nor signed-out status is displayed. Preserve account controls and explicit session errors; no authentication logic changes.
3. Add accessible minus/input/plus controls for both lengths, using existing calendar styles and code in `src/calendar/calendar.css` and `src/calendar/calendar.ts`. Buttons adjust valid whole numbers by one day, do not go below one, and do not submit or immediately change the displayed prediction. Invalid manually entered values receive an explicit error rather than being silently replaced.
4. Extend `tests/calendar.test.ts` for independent increment/decrement controls, the one-day lower bound, invalid values, and unchanged predictions before submission. Update `tests/site.test.ts` for the intentional calendar-only status omission, labels, and control markup; retain other pages' session-status checks.
5. Run the focused calendar tests, the full suite, build, and lint. Attempt browser verification only if domain policy allows it; report any unverified appearance or interaction.

Keep predictions, UTC arithmetic, storage behavior, other pages, and existing unrelated user changes unchanged. Retain this plan as required for changes affecting more than three files.

### Follow-up verification

- `node --import tsx --test tests/calendar.test.ts tests/site.test.ts`: initially failed for missing steppers, old copy, and the remaining session-status paragraph; all 18 tests passed after implementation.
- `npm test`: all 28 tests passed.
- `npm run build` and `npm run lint`: passed; the shared-bundle size warning remains.
- `git diff --check`: passed.
- The calendar interaction test covers independent plus/minus controls, the one-day lower bound, empty/invalid/fractional/unsafe values, unsafe increments, and unchanged predictions until submission.
- The calendar structure and shared-navigation tests cover the requested wording, accessible button labels, day units, calendar-only status omission, and preservation of other pages' session-status elements.
- Browser verification was attempted again but localhost access remains blocked by domain policy. Live stepper interaction, desktop/mobile appearance, and real signed-in rendering were not verified.

## Follow-up: fertile window, ovulation, and PMS estimates

**Scope:** Calendar calculator only. The user approved the timing rules and this plan; implementation affects six existing source/test files plus this plan.

### Timing and presentation

- Ovulation: the date 14 days before the next predicted period start.
- Fertile window: the five days before estimated ovulation plus ovulation day, inclusive.
- PMS: the seven days immediately before the next predicted period start.
- Repeat estimates using the submitted cycle length and UTC date arithmetic. Do not mark any date before the entered period start.
- Keep existing red entered/predicted period markers. Use light green for the fertile window, darker green for ovulation, and yellow for PMS, with matching legend entries and accessible date descriptions.
- For overlapping categories, show period first, then ovulation, then fertile window, then PMS. Ovulation's distinct marker replaces the fertile-window marker on that day.
- For cycles of 14 days or less, leave fertility/ovulation unmarked and show an explicit explanation that this timing rule cannot estimate them within such a cycle. Keep existing period and PMS calculations and validation.
- Label the new categories as estimates. Explain the timing rules and that cycle predictions cannot confirm ovulation and must not be used as reliable contraception guidance.
- Preserve the following-month opening behavior, month navigation, compact inputs, temporary memory-only calculations, and all Solid account/storage behavior.
- No new inputs, dependencies, API calls, storage, RDF vocabulary changes, or unrelated cleanup.

### Files and tests

1. Modify `src/calendar/days.ts`: extend the pure day classification using the existing period calculation as the priority case; retain the existing period helper and its tests.
2. Modify `src/calendar/calendar.ts`: apply estimated phase classes and accessible descriptions to current-month dates; report the short-cycle limitation explicitly.
3. Modify `src/calendar/calendar.css`: add the three phase colors using existing marker and legend patterns. Preserve the Today outline and current layout.
4. Modify `src/calendar/index.html`: add legend entries and clear estimate/timing/contraception copy.
5. Extend `tests/calendar.test.ts`: verify exact inclusive/exclusive boundaries, recurrence, month/year/leap-day transitions, no markers before the start, period/ovulation precedence, short-cycle limitations, rendered classes/descriptions, and replacement on resubmission.
6. Extend `tests/site.test.ts`: verify the legend entries and estimate guidance alongside existing page structure.

### Verification

- First run the new tests and confirm failure for missing phase calculations/rendering.
- Run `node --import tsx --test tests/calendar.test.ts tests/site.test.ts`, including a non-UTC timezone check for calendar calculations.
- Run `npm test`, `npm run build`, `npm run lint`, and `git diff --check`.
- Attempt website verification if browser access permits it; otherwise explicitly report unverified appearance and browser interaction.
- Synthetic example: with a `2026-11-10` start, 28-day cycle, and 4-day period, December opens with predicted period December 8–11, fertile window December 17–22 (ovulation December 22), and PMS December 1–7 and December 29–31 (continuing through January 4).

### Phase-estimates results

Implemented after user approval. This plan remains here because the phase feature changes more than three files.

- Initial calendar tests failed for missing phase calculations and rendering.
- A regression test also exposed a short-cycle fertile window crossing the next period boundary; the calculation was corrected so the full window takes priority over PMS, while period markings still take priority.
- `TZ=America/Los_Angeles node --import tsx --test tests/calendar.test.ts tests/site.test.ts`: all 20 tests passed.
- `npm test`: all 30 tests passed.
- `npm run build`: passed, including TypeScript checking; the shared-bundle size warning remains.
- `npm run lint` and `git diff --check`: passed.
- The inclusive-window test covers exact fertile/PMS boundaries, recurring estimates, year transitions, and no markings before the entered start.
- The leap/precedence/short-cycle test covers leap dates, period priority, the 14/15-day threshold, fertile/PMS overlap across a short-cycle boundary, and continuous periods.
- The calendar interaction test covers rendered classes, accessible descriptions, unchanged estimates before submission, replacement on resubmission, and the explicit short-cycle warning and its removal.
- The calendar structure test covers the legend and timing/contraception guidance.

Browser verification was attempted but localhost access remains blocked by domain policy. Actual desktop/mobile colors, browser interactions, and clinical accuracy were not verified; these are user-approved calendar estimates, not medical or contraception guidance. Tests used synthetic dates and no live Solid API calls.

## Follow-up: rename the navigation item to Predict

**Scope:** Rename only the main-menu label from "Calendar" to "Predict" on all eight pages. Keep `/calendar/`, active-page attributes, page titles, calendar headings, calculations, and all other navigation labels unchanged. No authentication, architecture, data schema, or dependency changes.

**Approval:** Approved by the user and implemented. This plan is retained because the shared menu is duplicated across more than three files.

**Files:**

- `src/index.html`
- `src/home/index.html`
- `src/calendar/index.html`
- `src/period-data/index.html`
- `src/mood/index.html`
- `src/statistics/index.html`
- `src/registration/index.html`
- `src/registration/prototype.html`
- `tests/site.test.ts`

**Steps:**

1. Extend the existing navigation test to require the "Predict" label for the unchanged `/calendar/` link on every page; verify it fails before editing the HTML.
2. Replace only the eight main-menu labels, preserving surrounding markup and unrelated user changes.
3. Run the focused site tests, `npm test`, `npm run build`, `npm run lint`, and `git diff --check`.
4. Report results and any unverified browser appearance. Retain this plan as required for changes affecting more than three files.

**Results:** The navigation-label regression test failed before the rename. `node --import tsx --test tests/site.test.ts` passed all 11 tests, including the "Predict" label on every page and unchanged routes. `npm test` passed all 30 tests. `npm run build`, `npm run lint`, and `git diff --check` passed; the shared-bundle size warning remains. Browser appearance was not verified.

## Signed-in Predict page (approved)

- Show the Predict menu item and `/calendar/` page only when the session is confirmed signed in; registration is not required.
- Hide the item and page content while restoring or checking the session. On a direct signed-out visit or logout, redirect to Home; keep session errors visible without redirecting when session restoration fails.
- Update visibility on login, logout, and identity/session changes. The gate uses session state independently of Pod registration checks.
- Keep the separate temporary prediction calculator on Home unchanged and available to signed-out visitors, as previously approved.
- Add failing focused tests first for signed-out, signed-in unregistered, signed-in registered, session failure, logout, and restored-session behavior, plus menu and direct-page wiring. Use fake sessions, not live APIs.
- Run focused tests, the full suite, build, lint, and `git diff --check`; retain this plan because the change affects shared navigation and multiple files.
