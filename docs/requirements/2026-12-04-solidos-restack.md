# SolidOS restack: implementation plan

**Goal:** Replace the current stack with SolidOS while restacking all existing screens and flows, including unverified prototypes, and leaving every file under `data/` byte-for-byte unchanged.

**Architecture:**
- Use `solid-logic` for Solid authentication and `solid-ui`, including its web components, for the applicable interface.
- Keep personal data in the user's Solid Pod; retain the existing vocabulary and compatibility with existing data.
- Replace React and Next.js with a SolidOS-based web application without another application framework.
- Select Pod access mechanisms only after the feasibility checks.

**Tech stack:** SolidOS and, at most, TypeScript for application code. Necessary SolidOS dependencies and development-only build/test tools are allowed; React, Next.js and other application frameworks are excluded. Test and local Pod tooling require approval before adding packages.

**Spec:** [Project requirements](../../PROJECT_REQUIREMENTS.md), qualified by the scope and constraints below.

## Global constraints

- **Scope:** Restack all existing screens and flows, including prototypes that cannot currently be verified. Preserve their existing behavior and interfaces where identifiable; do not complete missing tracking, analytics or registration functionality. Do not claim unverified behavior works.
- **Application stack:** Remove React and Next.js; do not substitute another application framework. Use only SolidOS and, if needed, TypeScript for application code, plus necessary SolidOS dependencies.
- **Dependencies:** No Inrupt package anywhere in the direct or transitive dependency tree. Verify the actual resolved tree, lockfiles, imports and browser-loaded scripts. Ask before changing `package.json` or adding packages; stop if the constraint and SolidOS requirements cannot be satisfied together.
- **Tests:** No test script is currently defined. Select and obtain approval for test tooling in Task 1. Once established, run its focused checks during each task and the complete suite and `npm run build` at the end. The existing build is not green; see the baseline below.
- **Old data:** Do not edit, remove, rename or generate files under `data/`, including untracked files. Preserve existing Pod resources and RDF vocabulary; do not migrate, overwrite or delete personal data as a side effect of the restack.
- **Privacy:** Use synthetic data and a local test Pod/identity provider; no production secrets, real health data or live third-party APIs in tests. Avoid logging WebIDs, tokens or health data.
- **Git:** Preserve existing worktree changes. Ask before deleting files, committing, pushing or releasing. Do not commit generated artifacts or secrets.
- **Plan approval:** Stop for user approval of this plan before implementation. Stop again if feasibility or the feature inventory reveals a material scope or architecture decision.
- **Offline limitation:** The user approved continuing when local HTTP access was denied. Run the checks available offline; report browser and local-Pod/OIDC integration tests as unverified, and do not claim independent end-to-end acceptance until those checks can be run.

### Current baseline and limits

- `npm run build` fails at lint/type validation, including duplicate login imports and undefined symbols in `pages/index.tsx`. There is no defined automated test command. No complete end-to-end feature has yet been confirmed working.
- The main page contains a Solid login/logout flow and intended Pod discovery/registration routing, but its build failure prevents treating that flow as verified. `pages/registrationIntro.tsx` displays a WebID and attempts Pod discovery; it is not evidence that registration works.
- Legacy dashboard, registration, statistics and mood pages exist outside Next.js routing. Some are placeholders or reference missing scripts; their presence alone does not establish working features. Confirm behavior before making parity claims.
- The locally installed `solid-ui` 5.0.1 exposes a components entry point, and `solid-logic` 6.0.0 lists a non-Inrupt OIDC client as a direct dependency. This does **not** establish that the full resolved graph is Inrupt-free or that the required APIs work.
- External SolidOS and Solid specification sites were inaccessible during initial planning. Verify their current original documentation and source before selecting APIs.
- Initial SHA-256 values, for independent comparison:

  ```text
  ca51058a27f08c9934db4b64a78418f9c4338917a6bfa163a0a78b36b6529728  data/SolidPeriodTrackerVocabulary.js
  d6f3911d52973107129263389b90dd5166b0ccd874c2c41d8458d37a8adfb98a  data/SolidPeriodTrackerVocabulary.ttl
  78562d5fb76e8912ef1a3fff1f70d8c626ece4e3c4f3a16ce36423bbfade3372  data/example-PeriodData.ttl
  ```

## Review focus

1. Login, redirect restoration, logout and denied/expired authentication: Tasks 1, 3 and 5.
2. Existing `data/` files and Pod resources, including access errors: Tasks 1, 3 and 5.
3. SolidOS API and complete dependency-tree compatibility without Inrupt: Tasks 1, 2 and 5.
4. Preservation of existing screens and flows versus completion of unfinished functionality: Tasks 1, 4 and 5.

---

## Task 1: Establish scope and feasibility

**Files:**
- Inspect: `pages/`, `components/`, `hooks/`, `utils.ts`, `accountData/`, `newAccount/`, `data/`, `package.json` and both lockfiles.
- Inspect: SolidOS source and documentation, plus the [Solid Protocol](https://solidproject.org/TR/protocol) and [Solid-OIDC](https://solidproject.org/TR/oidc) specifications.
- Test: existing build and any feasible isolated prototype checks; do not alter application files for inventory.

**Interfaces:**
- Consumes: the present worktree, including the user's existing changes.
- Produces: a screen and flow inventory with evidence and limitations; a verified version/API and dependency proposal; an approved test approach.

- [ ] **Step 1:** Record all `data/` paths and SHA-256 hashes outside `data/`; compare with the baseline above and preserve any pre-existing user changes.
- [ ] **Step 2:** Inventory routes, user-visible behavior and standalone pages. Distinguish observed working behavior from source-only intentions, placeholders and behavior blocked by the build. Do not infer functional parity from files alone.
- [ ] **Step 3:** Check the selected SolidOS component and authentication APIs, framework-free integration, browser support, runtime requirements and full dependency graph. Verify package provenance and whether any Inrupt package is present, including transitively.
- [ ] **Step 4:** Propose minimal test tooling and a local Solid Pod/OIDC setup; ask before adding packages or changing the manifest. Define exact test commands once approved.
- [ ] **Step 5:** Present the inventory, unresolved behavior and feasibility results. The user has chosen to restack unverified prototypes without completing missing functionality. Obtain a user decision if preservation of an ambiguous flow or an architecture or dependency choice needs clarification.

## Task 2: Prepare the approved stack and test harness

**Files:**
- Modify: `package.json` and the relevant lockfiles, only after approval.
- Test: approved test configuration and dependency checks.

**Interfaces:**
- Consumes: Task 1's approved dependency and test decisions.
- Produces: reproducible install, test commands and an Inrupt-free resolved dependency tree.

- [ ] **Step 1:** Add a check that detects Inrupt packages in the entire resolved tree and Inrupt imports or externally loaded scripts; demonstrate that it detects the current dependencies.
- [ ] **Step 2:** Apply the approved package changes, removing React and Next.js while preserving unrelated existing manifest edits and keeping lockfiles consistent. Do not install dependencies until the manifest changes or a required tool is confirmed missing.
- [ ] **Step 3:** Confirm the dependency check passes after a clean, reproducible install, including transitive and optional resolved dependencies. Investigate failures rather than hiding or excluding them.
- [ ] **Step 4:** Establish the approved test command and a local synthetic-data integration environment. Record any baseline failures and run focused checks.

## Task 3: Replace authentication and Pod access

**Files:**
- Modify: authentication and Pod access call sites identified in Task 1, including `utils.ts`, `pages/` and any other active consumers.
- Test: focused authentication and Pod integration tests in the approved test structure.

**Interfaces:**
- Consumes: Task 2's SolidOS packages and test environment.
- Produces: authenticated sessions and the Pod operations required by existing flows, without adding missing functionality.

- [ ] **Step 1:** Write failing tests for the agreed login, redirect restoration, logout, session expiry and error behavior, including the existing Pod discovery/access flows where identifiable.
- [ ] **Step 2:** Replace Inrupt imports and calls with verified SolidOS APIs. Use the authenticated session for any Pod requests; surface authentication and permission errors without exposing sensitive data.
- [ ] **Step 3:** Test against the local identity provider and Pod with synthetic fixtures. Verify existing resources are not overwritten or deleted and RDF terms remain compatible with `data/`.
- [ ] **Step 4:** Run focused tests, then the established suite and build; report any remaining pre-existing blockers explicitly.

## Task 4: Restack all existing interfaces and flows

**Files:**
- Modify: active application pages, components and styles identified in Task 1.
- Test: UI and browser tests for the inventoried screens and identifiable flows.

**Interfaces:**
- Consumes: Task 3's session and Pod interfaces and Task 1's screen and flow inventory.
- Produces: usable screens based on `solid-ui` and its web components, without Inrupt.

- [ ] **Step 1:** Write failing tests for each identifiable user journey and its important failure states, and check that all inventoried screens are retained. Include accessible labels and keyboard operation where applicable.
- [ ] **Step 2:** Replace the React/Next.js application and restack legacy pages with a framework-free SolidOS interface using verified web components. Preserve existing screens and identifiable behavior without treating placeholders as completed features.
- [ ] **Step 3:** Exercise the available journeys in a browser against the local test environment; check session transitions and errors without real personal data. Record flows that remain incomplete or cannot be verified.
- [ ] **Step 4:** Run the established suite and build. Update directly related setup and usage documentation.

## Task 5: Independent acceptance

**Files:**
- Inspect: all changed files, lockfiles and `data/`; update relevant documentation if verification exposes a mismatch.
- Test: the complete approved test suite, build and local end-to-end journeys.

**Interfaces:**
- Consumes: Tasks 1–4 and the baseline hashes.
- Produces: reproducible acceptance evidence and an explicit list of limitations.

- [ ] **Step 1:** Compare the full set of `data/` paths and SHA-256 hashes with Task 1's snapshot and the initial baseline; fail on additions, deletions, renames or content changes.
- [ ] **Step 2:** Verify the clean installed dependency tree, lockfiles, source imports and browser scripts contain no Inrupt packages. Confirm the application no longer uses React, Next.js or another application framework. Run the full test suite and build without weakening checks.
- [ ] **Step 3:** Map each existing screen and identifiable flow to an automated or independently repeatable browser check where possible, including failure states and synthetic Pod data. State explicitly which flows are incomplete or could not be verified.
- [ ] **Step 4:** Review the diff for privacy, preservation of existing work and accidental Pod writes. Document the exact commands, results, prerequisites and remaining risks.

---

## After the tasks

Offline verification during implementation: `npm ci --offline --no-audit --no-fund`,
`npm test`, `npm run lint` and `npm run build`. The dependency tree contains no
Inrupt packages, and the `data/` hashes match the baseline above. Browser, real
authentication, Pod integration and independent fresh review remain unverified.

1. **Fresh review:** Request an independent review of the completed changes, with special attention to the review focus. Address findings with a failing test first where applicable.
2. **Use it:** Demonstrate the result using synthetic data and the local test Pod. Do not access or modify a real Pod without separate permission.
3. **Ask me:** Is the result acceptable? Ask separately before any commit, push or release.
