# App-wide redesign: implementation plan

**Goal:** Give the entire web app a consistent, welcoming and mobile-friendly design for people unfamiliar with Solid. The user will judge the visual result in the browser.

**Architecture:**
- Apply a shared soft, calm visual style and consistent header across all existing pages.
- Place the same navigation below the header on every page, retaining existing routes and page-specific content.
- Retain the SolidOS account control, session handling, Pod checks and existing prototype behavior.

**Tech stack:** HTML, CSS, Pico CSS, Vite and Node's built-in test runner; existing SolidOS components and authentication.

**Spec:** User requirements in this conversation and [project requirements](../../PROJECT_REQUIREMENTS.md).

## Global constraints

- **Scope:** Apply the design to all eight existing built pages, including registration, dashboard, editing, mood and statistics prototypes. Preserve existing behavior; do not complete unfinished features or invent tracker data. Keep the main page's welcome message, sign-in and navigation visible when logged out; do not show personal tracking information before sign-in.
- **Design:** Use warm neutrals, muted pinks and rounded shapes. Put navigation directly below the header on every page. Remove the Solid emblem from the interface; use the existing blood image as the app icon. Use language understandable to people unfamiliar with Solid while keeping account setup discoverable.
- **Dependencies:** The user chose Pico CSS as an npm dependency. Add only this dependency, keep the lockfile consistent, and check compatibility with existing SolidOS styles and the no-Inrupt policy. No other new dependencies without approval.
- **Tests:** Run `node --test tests/site.test.cjs` for focused site checks and `npm test` for the whole suite, from the repository root. Also run `npm run lint` and `npm run build` before reporting.
- **Old data:** Preserve the existing Solid Pod behavior and data model. Do not change files under `data/`, migrate data or write to a user's Pod as part of this redesign.
- **Privacy:** Do not use real health data, production secrets or live third-party APIs in tests. Use synthetic data and mocked session/Pod states.
- **Git:** Preserve existing worktree changes. Do not commit, push or release without permission.
- **Approval:** Stop after revising this plan and wait for approval before implementation. Ask again if an unresolved decision materially changes the design or scope.

## Review focus

1. All pages have consistent navigation beneath the header, valid destinations and a usable account control; the logged-out welcome page does not display personal data. Task 1 covers page structure.
2. Sign-in, session restoration, Pod discovery, errors and registration redirects retain their existing behavior. Task 2 covers regression checks.
3. Forms, the dashboard calendars and navigation remain readable and usable on narrow screens and desktop. Tasks 1 and 3 cover responsive design and browser review.
4. Prototype links and copy do not imply that unfinished tracking features already work. Tasks 1 and 3 cover content and navigation.

---

## Task 1: Restructure and style all pages

**Files:**
- Modify: `index.html`, `home/index.html`, `registrationIntro/index.html`, `newAccount/registrationIntro.html`, and the four pages in `accountData/`. Add consistent headers and navigation, retain page-specific content and use `public/images/blood.png` as the app icon.
- Modify: `src/app.css` and `accountData/calendar.css`. Apply Pico and the agreed shared visual style; make the calendars usable on mobile.
- Modify: `src/main.js` if needed to load the framework consistently.
- Modify: `package.json` and `package-lock.json`. Add the approved Pico CSS dependency.
- Test: `tests/site.test.cjs`. Add focused checks across the built pages for navigation placement, valid destinations, icon usage and preserved account/status hooks.

**Interfaces:**
- Consumes: the existing account component, session/Pod status hooks, image assets, calendar and page URLs.
- Produces: consistent, accessible and responsive page layouts with a header followed by navigation, without changing application functionality.

- [ ] **Step 1:** Add focused tests for the agreed shared page structure, existing navigation destinations and app icon; run them and confirm the new assertions fail for the expected reason.
- [ ] **Step 2:** Add Pico CSS, checking its compatibility with SolidOS components and existing page-specific styles.
- [ ] **Step 3:** Restructure and style every built page for mobile and desktop. Keep the account control, status/error hooks, calendar and prototype notices functional; retain the registration form's disabled behavior.
- [ ] **Step 4:** Run the focused site tests and address any regressions. Do not commit without permission.

## Task 2: Preserve existing session and navigation behavior

**Files:**
- Modify only if necessary: `src/session.mjs`, `src/pod.mjs` and directly related documentation.
- Test: `tests/session.test.cjs`, `tests/pod.test.cjs` and `tests/site.test.cjs` as appropriate.

**Interfaces:**
- Consumes: Task 1's page structure and the existing authentication and Pod interfaces.
- Produces: unchanged sign-in, session restoration, error reporting, Pod discovery and registration routing.

- [ ] **Step 1:** Identify whether any copy or integration change affects shared session/Pod behavior. Add a failing focused test for each behavior actually changed, including relevant logged-out and error states.
- [ ] **Step 2:** Make only changes needed for the redesign; preserve the account setup path, status accessibility and error visibility. Do not expose a WebID unnecessarily or hide actionable failures.
- [ ] **Step 3:** Run the relevant focused tests, then `npm test`, `npm run lint` and `npm run build`. Update directly related setup or usage documentation if needed.

## Task 3: Browser acceptance

**Files:**
- Inspect: all changed pages, styles, dependency manifests and directly affected tests.

**Interfaces:**
- Consumes: the completed app-wide redesign and existing prototype routes.
- Produces: a locally running app for the user's visual evaluation and a concise verification report.

- [ ] **Step 1:** Start the app and verify it responds locally. Check every built page at mobile and desktop widths, including overflow, navigation, keyboard focus, readable text, forms, calendar layout and account control. Check reachable session/error states with mocks or a local test setup, without real personal data.
- [ ] **Step 2:** Confirm navigation reaches its existing destinations, the Solid emblem is absent from the interface, the blood image is used as the app icon and unfinished features remain clearly identified.
- [ ] **Step 3:** Report test/build results, edge cases covered and anything not verified. If browser or local authentication access is blocked, report the limitation rather than claiming verification.

---

## After the tasks

1. **Fresh review:** Review the completed diff, especially session preservation, accessibility and consistent styling; fix confirmed regressions with a failing test first.
2. **Use it:** Open the app in the browser so the user can evaluate the design. Use synthetic data rather than a real Pod.
3. **Ask me:** Is the visual result acceptable? Ask separately before committing, pushing or releasing.
