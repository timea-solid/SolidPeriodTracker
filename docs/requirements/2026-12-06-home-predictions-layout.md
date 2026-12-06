# Main-page predictions and full-access layout

**Goal:** Show the existing prediction calculator on the main page as well as the Predict page, with centered information blocks above and below it.

## Approved location decision

The user chose to show the calculator on both the main page and the existing Predict page. Keep the Predict menu item and `/calendar/` route.

## Layout and behavior

1. Preserve the main-page hero, header, navigation, and footer.
2. Below the hero, arrange these blocks vertically:
   - Centered "YOUR DATA, YOUR CHOICE" content and the Pod explanation, without the "Your cycle. Your data." subheading.
   - The existing two-card prediction form and calendar, with the same responsive layout and behavior as the Predict page.
   - The centered account card, renamed from "Your account" to "For full access".
3. Under "For full access", show "Register to log your periods and moods." as plain text, followed by the same "Get started" action used in the hero, linking to `/registration/`. Omit the account-status line and external get-a-Pod link. Keep explicit session errors and existing Pod-discovery messages.
4. Reuse the existing `/calendar/calendar.ts` and `/calendar/calendar.css` on the main page. Keep calculation logic in one place; use the same static calculator markup as the existing screen, following the repository's HTML-page pattern. Do not introduce a component framework or a new template-loading mechanism.
5. Preserve date inputs, compact steppers, following-month opening, month navigation, phase colors, validation, medical/contraception caveats, and short-cycle warnings.
6. Calculator values remain temporary page memory only. Values are not shared or persisted between the two pages.
7. Preserve existing Solid account initialization and the main-page Pod check, including its existing registration redirect when the tracker container is missing. No authentication or storage changes.

## Files

- Modify `src/index.html`: load existing calculator assets, center/order the information sections, include the calculator, and relocate/rename the account card.
- Modify `src/shared/app.css`: make the main-page information and full-access blocks centered with constrained readable widths; keep calculator cards outside those text sections so styles do not affect their layout.
- Modify `tests/site.test.ts`: verify section order, full-access copy, one calculator instance per page, shared assets, and the full input/legend/validation structure on both pages. Preserve existing account, navigation, route, and statistics-removal tests.
- Modify `README.md`: describe temporary predictions available on both pages and preserve the remaining prototype limitations.
- Leave the Predict page's implementation and unrelated user changes unchanged.

## Tests and review focus

- Main-page order is data explanation, calculator, then full access.
- Both pages load the same calculator code/styles and have exactly one form and calendar container; local links and assets resolve.
- Existing calendar tests cover actual calculation, phase boundaries, validation, steppers, icon geometry, following-month selection, and resubmission.
- Existing fake Solid tests continue covering account/Pod behavior, with no live APIs or real health data.
- Check desktop/mobile centering and the calculator from the running page if browser permissions allow. Report any unverified appearance, browser interaction, or live account flow.

## Implementation and verification

1. Add focused main-page and shared-calculator tests; run them and confirm failure for the missing embedded calculator/layout.
2. Make the smallest existing-file changes described above.
3. Run `node --import tsx --test tests/site.test.ts tests/calendar.test.ts`, then `npm test`.
4. Run `npm run build`, `npm run lint`, and `git diff --check`.
5. Attempt browser verification using synthetic dates, without entering real health data or using production secrets.

## Approval

The user accepted the plan and implementation is complete. This plan is retained because the change affects more than three files and the main-page layout.

## Results

- New focused tests failed before implementation for the missing main-page calculator, assets, and section order.
- `node --import tsx --test tests/site.test.ts tests/calendar.test.ts`: all 20 tests passed.
- `npm test`: all 30 tests passed, including the existing fake account/Pod behavior and removed-statistics route checks.
- `npm run build`: passed, including TypeScript checking. The build shares the existing calculator bundle between the two pages; the shared account-bundle size warning remains.
- `npm run lint` and `git diff --check`: passed.
- The welcome/registration test verifies data explanation → calculator → full-access order, corrected registration copy, relocated account messages, and the existing registration prototype.
- The shared-calculator structure test verifies exactly one calculator on each page, common assets, inputs, steppers, legend, validation alert, and estimate guidance.
- Existing calendar interaction tests preserve following-month selection, navigation, validation, independent submitted state, phase boundaries, short-cycle warnings, and centered vector icons.

Browser verification was attempted at the main-page URL, but localhost is still blocked by domain policy. Actual desktop/mobile centering, main-page browser interaction, and live Solid login/Pod redirects were not verified. No live third-party APIs or real health data were used in tests.

## Follow-up: match the prediction button to Get started

**Scope:** Use the existing `.primary-link` action style for the prediction submit button on both the main page and Predict page. Approved by the user and implemented; this plan is retained because the change touches more than three files.

1. Add `.primary-link` to the existing prediction `<button type="submit">` in `src/index.html` and `src/calendar/index.html`. Keep its current label and submit behavior.
2. In `src/calendar/calendar.css`, remove the prediction button's pill-radius and font-weight overrides so the shared rounded-rectangle shape, rose colors, padding, and typography apply. Preserve its existing full-width layout and bottom placement.
3. In `src/shared/app.css`, make the shared action style borderless so native submit buttons and existing action links have the same border appearance; existing Get started links remain visually unchanged.
4. Update `tests/site.test.ts` to require the shared action class and native submit type on both pages. Existing calendar tests continue checking submission, predictions, navigation, and validation.
5. Run the focused site/calendar tests, full suite, build, lint, and whitespace check. Report any unverified browser appearance.

No prediction, route, authentication, storage, dependency, or other UI changes. Retain this plan as required for changes affecting more than three files.

**Verification:** The new shared-action test failed before implementation. `node --import tsx --test tests/site.test.ts tests/calendar.test.ts` passed all 20 tests, including shared styles/native submit markup on both pages and unchanged prediction behavior. `npm test` passed all 30 tests. `npm run build`, `npm run lint`, and `git diff --check` passed; the shared-bundle size warning remains. Browser verification was attempted but localhost access remains blocked, so actual appearance was not verified.
