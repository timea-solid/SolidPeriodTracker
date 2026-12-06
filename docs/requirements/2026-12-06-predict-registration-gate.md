# Gate Predict by registration

## Goal

Hide Predict navigation and content from signed-in users whose Pod does not contain the registration marker.

## Proposed behavior

- Show Predict only after the session is confirmed and the signed-in identity is confirmed registered.
- If an authenticated user directly opens Predict and the marker is confirmed missing, keep the page hidden and redirect to Get started.
- Keep Predict hidden while session or Pod registration state is unknown; show the existing error instead of treating errors as unregistered.
- Preserve the current logged-out behavior and access for registered users.

## Scope

- Combine registration state with the existing Predict session gate in `src/shared/main.ts` and `src/account/session.ts`.
- Extend the registration observer to redirect direct authenticated Predict visits only after a confirmed missing marker.
- Update focused access tests, `AGENTS.md`, and directly related documentation.

## Verification

- Run focused session/Pod tests, the full suite, lint, build, and `git diff --check`.
- Cover registered, unregistered, unknown/error, and logged-out states.

## Approval

Approved by the user before implementation.

## Result

Predict navigation and content now require a confirmed registered session. Direct authenticated visits redirect to Get started after a confirmed missing marker; unknown Pod status keeps the page hidden without redirecting. The existing logged-out behavior is unchanged.

## Verification results

- `npx tsx --test tests/pod.test.ts tests/session.test.ts`: 37 passed.
- `npm run lint`: passed.
- `npm run build`: passed; Vite reported its large-chunk advisory.
- `npm test`: 70 passed, 1 failed in `tests/site.test.ts` (`every page has the same navigation...`), due to the pre-existing missing session-status element on the registration page.
- `git diff --check`: passed.
- The site markup test for Predict now passes; no browser-based/live-session validation was performed.
