# Feature-based structure: implementation plan

**Goal:** Organize the application's HTML, JavaScript and CSS under `src/` by feature, without changing its appearance or functionality.

**Architecture:**
- Make `src/` Vite's application root, with the welcome page at `src/index.html`.
- Group the calendar page, rendering code, date calculations and CSS in `src/calendar/`.
- Group the registration screens in `src/registration/`; place period data, mood, statistics and the additional home screen in their own feature folders.
- Keep shared app setup and styling in `src/shared/` and account/session and Pod logic in `src/account/`.
- Keep build configuration, tests, documentation, public assets and `data/` outside `src/`.

**Tech stack:** HTML, CSS, vanilla JavaScript modules, Vite, SolidOS and Node's built-in test runner.

**Spec:** User requirements in this conversation and [project requirements](PROJECT_REQUIREMENTS.md).

## Global constraints

- **Dependencies:** No new packages.
- **Tests:** Run `node --test tests/site.test.cjs tests/calendar.test.cjs` for focused checks and `npm test` for the whole suite, from the repository root. Also run `npm run lint` and `npm run build`.
- **Old data:** Leave all files in `data/` byte-for-byte unchanged, including the JavaScript vocabulary file. Preserve vocabulary identifiers, Solid Pod data and discovery behavior; do not migrate or write user data.
- **Routes:** Existing URLs need not be preserved. Use `/` for the welcome page, `/home/`, `/calendar/`, `/period-data/`, `/mood/`, `/statistics/`, `/registration/` and `/registration/prototype.html` for the remaining screens. Update navigation and the Pod-discovery redirect accordingly.
- **Behavior:** Keep all eight screens, accessible status and error hooks, sign-in, prototype limitations, synchronized calendar controls, icon, styling and version footer. Load styles in the HTML head.
- **Privacy:** Do not use real health data, production secrets or live third-party APIs in tests; use mocks and synthetic data.
- **Git:** Preserve existing worktree changes. Do not commit, push or release without permission.
- **Approval:** Wait for approval before implementation. Approval includes moving the existing application files away from their current paths and updating the lint script in `package.json`.

## Review focus

1. Every new route and local asset must work in development and the production build. Task 1 tests routes, links and output.
2. The Pod-discovery redirect, session handling and registration prototype must still work. Task 1 updates and tests affected paths; existing session and Pod tests cover their behavior.
3. Both calendar months and controls must behave as before, including across a year boundary. Task 1 retains the existing calendar tests.
4. No vocabulary or example data may change. Task 2 verifies the `data/` files remain untouched.

---

## Task 1: Move the app into feature folders

**Files:**
- Move: `index.html` to `src/index.html`; `home/index.html` to `src/home/index.html`.
- Move: `accountData/dashboard.html`, `accountData/calendar.js`, `accountData/calendar.css` and `src/calendar.mjs` into `src/calendar/`, using `index.html` for the page.
- Move: `accountData/editData.html`, `accountData/moodLogs.html` and `accountData/statistics.html` to `src/period-data/index.html`, `src/mood/index.html` and `src/statistics/index.html`.
- Move: `registrationIntro/index.html` and `newAccount/registrationIntro.html` to `src/registration/index.html` and `src/registration/prototype.html`.
- Move: `src/main.js` and `src/app.css` to `src/shared/`; move `src/session.mjs` and `src/pod.mjs` to `src/account/`.
- Modify: `vite.config.mjs`, `package.json`, affected HTML, JavaScript imports and `README.md` for the new structure, routes and build configuration.
- Test: `tests/site.test.cjs`, `tests/calendar.test.cjs`, `tests/session.test.cjs`, `tests/pod.test.cjs` and `tests/stack.test.cjs` as affected by paths. Retain existing behavioral assertions.

**Interfaces:**
- Consumes: the existing screens, shared account and Pod logic, calendar, public icon and package version.
- Produces: the feature folders and routes above, with Vite serving `public/` and building to the repository's `dist/`.

- [x] **Step 1:** Add focused checks for the new page locations, navigation destinations, Pod redirect and calendar paths; verify they fail for the expected reason.
- [x] **Step 2:** Move the files, update links and imports, set Vite's root, public directory, output directory and page inputs, and adjust the lint script and documentation.
- [x] **Step 3:** Update existing tests for moved paths without weakening behavior checks. Test the focused cases and verify all eight routes and their local assets in both Vite development and production output, including version substitution.

## Task 2: Verify behavior and review

**Files:**
- Inspect: the complete diff, affected tests and generated build output.
- Test: existing suite and focused route/build checks.

**Interfaces:**
- Consumes: Task 1's feature structure and build.
- Produces: a verified app ready for the user's browser evaluation.

- [x] **Step 1:** Run `npm test`, `npm run lint` and `npm run build`; check that `data/` remains unchanged and unrelated worktree changes remain intact.
- [x] **Step 2:** Review the diff for broken links, assets, session behavior, redirect and unintended visual changes. Fix confirmed regressions with focused tests.
- [x] **Step 3:** Where browser access is available, check the screens and calendar at desktop and mobile widths; otherwise report the limitation. Do not use real Pod data. Browser access to localhost was blocked.
- [x] **Step 4:** Report commands and results, edge cases covered, the plan location and anything not verified.

---

## After the tasks

1. **Fresh review:** Review the complete change and address confirmed regressions.
2. **Use it:** Open the app for the user's visual evaluation if the environment permits.
3. **Ask me:** Ask separately before committing, pushing or releasing.
