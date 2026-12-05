# Contributing

Thank you for helping improve Solid Period Tracker. Bug reports, ideas,
documentation and code contributions are welcome.

## Get started

Install Node.js 20.19+ within 20.x, 22.13+ within 22.x, or 24+. Then clone the repository and run:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. See the [README](README.md) for setup
details and current prototype limitations.

## Proposing a change

1. For a bug or feature, open an issue describing the problem or idea. For
   larger changes, discuss the approach before starting work.
2. Create a branch in your fork, make a focused change and add tests for any behavior you introduce or fix.
3. Run the checks below. Describe the change, how you tested it and any
   limitations in your pull request; link the related issue if there is one.
4. Respond to review feedback and update the pull request as needed. A
   maintainer decides whether to merge it.

```bash
npm test
npm run lint
npm run build
```

## AI-assisted contributions

Disclose any AI assistance in your pull request description. Review and test the contribution yourself; you remain responsible for its correctness and for having the right to submit it.

## Privacy and security

Use synthetic data for testing. Do not include real health data, credentials or other secrets in issues, pull requests, logs or test fixtures. Report security vulnerabilities privately using the instructions in [SECURITY.md](SECURITY.md), not in a public issue.

## Contribution rights

The project's original code is all rights reserved; see [LICENSE](LICENSE)
for the applicable restrictions and GitHub-related permissions.

The intention is for copyright in contributed code to be assigned to Timea
Turdean, with all rights reserved. You may be asked to sign a copyright
assignment agreement before your contribution is merged. An assignment can
transfer ownership rights, subject to its terms and applicable law; submitting or merging a pull request alone does not establish that transfer.

Before submitting a contribution, make sure you have the rights needed to
share it and, if requested, assign it. Third-party material remains subject to its own license.
