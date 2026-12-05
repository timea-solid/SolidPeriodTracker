# Welcome to Solid Period Tracker! <img src="https://media.giphy.com/media/hvRJCLFzcasrR4ia7z/giphy.gif" width="28">

[![Join the chat at https://gitter.im/solid/SolidPeriodTracker](https://badges.gitter.im/solid/SolidPeriodTracker.svg)](https://gitter.im/solid/SolidPeriodTracker?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge&utm_content=badge)

Solid Period Tracker is a project, for now in an incipient phase, build with Solid.
The available Period Tracker Apps have a questionable implementtion when it comes to 'where and how the data is stored and used'. There have been reported issues on this topic over the past years[[1]](https://www.vice.com/en/article/8xe4yz/menstrual-app-period-tracker-data-cyber-security)[[2]](https://www.smh.com.au/technology/the-vicious-cycle-of-tracking-periods-with-apps-20190920-p52t7k.html)[[3]](https://www.mirror.co.uk/news/uk-news/period-tracker-app-spied-told-20807187) but with the recent RvW topic [[1]](https://www.theguardian.com/world/2022/jun/28/why-us-woman-are-deleting-their-period-tracking-apps)[[2]](https://www.dw.com/en/period-trackers-how-apps-exploit-your-menstrual-cycle/a-62289461)[[3]](https://www.vice.com/en/article/qjkpbq/period-tracking-apps-data-privacy-safety), it simply filled our cups and prompted the creation of this repository. We believe Solid to be the protocol and technology which should be at the base of such social themes. 

# Contributors
* [Jon Wilson](https://github.com/YetAnotherJonWilson)
* [Anna Kallenborn-Bolden](https://github.com/solid-akb)
* [Timea Turdean](https://github.com/timea-solid)

Everyone else is welcome to contribute to the project. 
To get started: we invite you to introduce yourself on our [Gitter Channel](https://gitter.im/solid/SolidPeriodTracker). We can find together the best way you can be part of this project.
If for some reason Gitter does not work for you, let's have a private conversation. Drop me an email at timea.turdean@gmail.com.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development and submission guide.

# Resources
* to read for design & features: https://www.vox.com/the-goods/2018/11/13/18079458/menstrual-tracking-surveillance-glow-clue-apple-health

## Attributions 

* Blod drop icon made by [srip](https://www.flaticon.com/authors/srip) from [www.flaticon.com](https://www.flaticon.com/);
* Calendar HTML and JS is based on [cdd-trick.com](https://css-tricks.com/how-to-make-a-monthly-calendar-with-real-data/);

## Security

For private vulnerability reporting, see [SECURITY.md](SECURITY.md).

## License

The project's original code is all rights reserved. See [LICENSE](LICENSE).
Third-party material remains subject to its own terms.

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
are organized by feature under `src/`: calendar, period data, mood, statistics,
registration and home, with shared setup and account logic in `shared/` and
`account/`. Public assets remain in `public/`, tests in `tests/`, and vocabulary
and example data in `data/`. The page URLs reflect the feature folders; old
URLs are not retained. The footer displays the version from `package.json` and
links to the project's GitHub releases.

## Prototype limitations

Registration, editing, mood logging and statistics remain unfinished prototypes.
The registration form does not save data. The dashboard calendar displays dates
but does not read or predict periods.
All pages share the same navigation and styling; the calendar remains a date-only
prototype rather than a prediction or period history. Its month controls move
both calendars together, and Today returns to the current and next month.

The offline tests cover calendar boundaries, session display, mocked Pod discovery
and the no-Inrupt dependency policy. They do not verify a real login, Pod access,
browser behavior or compatibility with an identity provider. Before relying on the app, test those
flows using a local test Pod and synthetic data; do not use real health data for
testing. The files in `data/` remain unchanged.

See the [SolidOS restack plan](docs/requirements/2026-12-04-solidos-restack.md)
for the scope, constraints and acceptance checks.
See the [app-wide redesign plan](docs/requirements/2026-12-05-main-page-redesign.md)
for the design scope and browser acceptance checks.
