# Welcome to Solid Period Tracker! <img src="https://media.giphy.com/media/hvRJCLFzcasrR4ia7z/giphy.gif" width="28">

Solid Period Tracker is a project, for now in an incipient phase, build with Solid.
The available Period Tracker Apps have a questionable implementtion when it comes to 'where and how the data is stored and used'. There have been reported issues on this topic over the past years[[1]](https://www.vice.com/en/article/8xe4yz/menstrual-app-period-tracker-data-cyber-security)[[2]](https://www.smh.com.au/technology/the-vicious-cycle-of-tracking-periods-with-apps-20190920-p52t7k.html)[[3]](https://www.mirror.co.uk/news/uk-news/period-tracker-app-spied-told-20807187) and with the RvW topic [[1]](https://www.theguardian.com/world/2022/jun/28/why-us-woman-are-deleting-their-period-tracking-apps)[[2]](https://www.dw.com/en/period-trackers-how-apps-exploit-your-menstrual-cycle/a-62289461)[[3]](https://www.vice.com/en/article/qjkpbq/period-tracking-apps-data-privacy-safety), it simply filled our cups and prompted the creation of this repository. We believe Solid to be the protocol and technology which should be at the base of such social themes. 

## Attributions 

* Blod drop icon made by [srip](https://www.flaticon.com/authors/srip) from [www.flaticon.com](https://www.flaticon.com/);
* Calendar HTML and JS is based on [cdd-trick.com](https://css-tricks.com/how-to-make-a-monthly-calendar-with-real-data/);

# Getting Started
The app uses SolidOS web components and `solid-logic` for authentication. Install
Node.js 24 or newer, then run:

```bash
npm ci
npm run dev
```

Open the URL printed by Vite (normally [http://localhost:5173](http://localhost:5173)).
Use the account control to sign in with a Solid identity or sign out.
The home page checks the first Pod listed in the WebID profile for a
`periodTracker/` container and opens the registration prototype if it is absent.
It reports access or discovery errors instead of treating them as absence.

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

Application code, tests and tooling are written in TypeScript. `npm run
typecheck` checks them without emitting files; the build runs this check before
Vite bundles the app. Linting uses Neostandard and type-aware TypeScript rules,
with `tsconfig.test.json` for test files.
The local `solid-logic` declarations cover only the
interfaces used here because the installed package does not ship its advertised
declarations.

`npm start` previews the production build. Production hosting must serve the
generated `dist/` directory and its subdirectories. Application pages and code
are organized by feature under `src/`: calendar, period data, mood,
registration and home, with shared setup and account logic in `shared/` and
`account/`. Public assets remain in `public/`, tests in `tests/`, and vocabulary
and example data in `data/`. The page URLs reflect the feature folders; old
URLs are not retained. The footer displays the version from `package.json` and
links to the project's GitHub releases.
Vite runs in multi-page mode and returns 404 for missing pages. Production
hosting should not rewrite missing page URLs to the welcome page.

## Prototype limitations

Registration, editing and mood logging remain unfinished prototypes.
The registration form does not save data. Temporary cycle predictions are
available on both the main page and the Predict page. Enter a last period start,
cycle length and period duration to view estimated periods, fertile windows,
ovulation and PMS. Each page keeps its own preview in memory; inputs are not
saved anywhere or shared between pages, and reloading clears the preview.
Submitting opens the following month; month navigation and Today remain
available. These estimates cannot confirm ovulation and must not be used for
contraception. All pages share the same navigation and styling.

The offline tests cover calendar boundaries, session display, mocked Pod discovery
and the no-Inrupt dependency policy. They do not verify a real login, Pod access,
browser behavior or compatibility with an identity provider. Before relying on the app, test those
flows using a local test Pod and synthetic data; do not use real health data for
testing. The files in `data/` remain unchanged.

See the [SolidOS restack plan](docs/requirements/2026-12-04-solidos-restack.md)
for the scope, constraints and acceptance checks.
See the [app-wide redesign plan](docs/requirements/2026-12-05-main-page-redesign.md)
for the design scope and browser acceptance checks.
