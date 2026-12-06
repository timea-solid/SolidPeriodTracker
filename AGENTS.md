# AGENTS.md

## Commands

Run one test class while you work, and the full suite before you report.

## Before you write code

- Ask before you write code when two readings of the request would lead to different results.
- Write a plan and wait for my approval when a change touches the public API, the vocabulary or data schema, authentication or the architecture, or more than 3 files. The plan goes to `docs/requirements/YYYY-MM-DD-<topic>.md`.
- Copy the pattern of the closest existing feature.
- For structure, paths and conventions, follow the existing code over this file, and tell me where they disagree. The boundaries below always hold.

## While you write code

- Do not move away from the Solid-first model.
- Do not replace the RDF vocabulary with ad hoc JSON-only structures.
- Prefer clear, maintainable structure over framework-heavy complexity.
- For now, focus on the web app and Solid interaction.
- Make the smallest change that solves the task. Leave nearby code as it is: no refactoring, no extra features, no cleanup.
- Change an existing file before you create a new one.
- Modern, usable interface for managing data.
- Clear views for adding/editing entries and viewing statistics.
- Should feel like a real web app, not an experimental prototype.
- Fix a bug in two steps. First write a test that fails because of the bug, then change the code until it passes.

## Done means

- The build and the tests pass, and you ran them in this session. Report each command and its result.
- New behavior has a unit test. A change that crosses the API, the database or another service also has an integration test.
- You listed the edge cases the change adds, and the test that covers each one.
- If the change had a plan, you said where you left it, and why.
- You said what you did not verify.
- The pull request description is 10 lines or fewer: what changed and why, how to check it, and where the reviewer should start. The rest of the report goes in a comment.

## Boundaries

Never:

- Commit a secret.
- Call a live third-party API or use a production secret in a test. Use the fakes ones.
- Delete, skip or weaken a test to get a green run.
- Edit generated code (`dist`). Change the source and generate it again.
- Add a `Co-Authored-By` trailer or a "Generated with" footer to a commit or a pull request. Commit as the configured git user: whoever commits owns the change. If the project has an AI disclosure policy, follow that policy instead.

Ask first:

- Before you delete a file, or discard changes you did not make.
- Before you add a npm package.
- Before you change `paclage.json` or `.github/workflows/*`.
- Before you push, force-push or amend a commit.
- Before you create a cloud resource or do anything else that costs money.

## Decisions already made

Do not reopen these without a concrete reason.

- Always assume the data is in a Solid Pod.
- Timestamps are UTC. Use `DateTime.UtcNow`, never `DateTime.Now`.
- A user is registered only when signed in and a readable RDF registration marker exists at `<storage>/apps/PeriodTracker/registration.ttl` in an advertised Solid storage.
- Treat a missing marker as unregistered; access or network errors are unknown/error states, not proof of registration or non-registration.
- Use the exact, case-sensitive `<storage>/apps/PeriodTracker/` path. Do not migrate or delete resources from older or differently cased paths. Create the marker conditionally and never overwrite an existing resource.
- If a WebID advertises multiple `space:storage` locations, let the user choose rather than silently selecting one. Registration writes require explicit consent; consent does not grant Solid permissions.
- Recheck the active identity around asynchronous Pod operations; results from a logged-out or changed session must not update the UI or trigger redirects.
- Redirect registered users to Predict on login. Gate Predict navigation/content, Home/Get started, and Period data/Mood according to registration state; authenticated unregistered Predict visits go to Get started.
- Centralize namespace IRIs used by JS/TS in `src/data/prefixes.js`; keep Turtle `@prefix` declarations in Turtle files.
- Use the exported vocabulary URL and version from `src/data/SolidPeriodTrackerVocabulary.js` wherever app code needs them; keep Turtle static and test its ontology URL/version and example prefix against those exports.
- Keep the exact Period Tracker Pod container path as an independent export in `src/data/SolidPeriodTrackerVocabulary.js`; never derive it from the vocabulary URL.
- Record `dcterms:created` on the registration marker; put vocabulary `dcterms:conformsTo`/`owl:versionInfo` and application `schema:softwareVersion` on `https://solidperiodtracker.github.io/`. Source the app version from `package.json` and do not migrate existing markers.
- Keep reusable Pod operations in `src/shared/solid/pod.ts` and WebID profile operations in `src/shared/solid/webid.ts`; keep session and UI observers in the account layer.

## When I correct you

Find the root cause. If a type, an analyzer, a test or a CI check can stop the mistake, propose that check. Propose a line for this file only when nothing can check the rule. I decide what goes in.