# Build: the shape of the code, and how it is built and run

Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; package 1.1 built the layout and the rules' checks (§1) and the toolchain, contracts, boot script and build (§2); package 1.2 added the composition root, the Temporal fallback, a fifth compiler project and the browser journeys; package 1.3 added the shell, the router, the screens' registries, the presets, first run, settings and the start-up capability check. Today's code, now in `legacy/`, is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. The shape of the code

```text
source/
  boot.ts        the early boot script (§2), inlined first in the page
  main.ts        the app's entry: fills in Temporal where the browser lacks it, then starts the app
  root.ts        the composition root, the one module that wires data to the rest
  temporal-fallback.ts  the Temporal fallback, fetched only where Temporal is missing (§2)
  shell.html     the HTML shell the build fills in
  domain/        the table of kinds: fields, codecs, format numbers; the shared vocabularies (places, sections)
  core/          pure: no screen, no storage, no clock (the date is passed in), no randomness
    rules.ts     every threshold and number, named, with its reason and source
    kernel/      ids, the 04:00 day, dates (Temporal)
    plan/        slots, choices, rotation, schedules and quotas, occurrences
    nutrition/   composition, dishes, targets, intake, coverage, averages, bands
    checks/      the plan-check registry
    training/    today's metrics (agg, target, sug, streak, e1, standards, DOTS, plates, quick log)
    search/      food search: spelling and sound keys
    derive/      what each screen shows, worked out from records, facts and the library
  data/          IndexedDB and localStorage: the only code that touches storage; the one write path
  app/           commands (the one way anything is written), undo, the session, profiles, start-up
  ui/shell.ts    the person's app: tab bar, the screen the address names, notices, the undo line, the For family door
  ui/first-run.ts, ui/start-screens.ts  first run, and what start-up found when it is not a person's app
  ui/kit/        routes, colour roles, components, motion, SVG charts, the English/Hindi word list, the kit gallery
  ui/art/        the jointed figure and muscle shapes
  ui/places/     screens (today, food, training, body, more, settings) and Today's sections, each registered once
  ui/presentations/  gym, everything, simple (data only)
  worker/        the service worker (package 1.7)
content/         the library: nutrients, foods, dishes, supplements, exercises, plans, reference tables, art
contracts/       the executable contracts (§2)
build/           what `npm run` runs: toolchain, typecheck, lint, test, build, check
tools/           what the build and the tests share: projects, layers, the app build, budgets
tests/           tests of the whole repository: dependency direction, contracts, budgets, build, negative probes,
                 the storage registry; browser/ holds the fake browser for data tests, the site the journeys share,
                 and the journeys and the tap timing in Chromium
legacy/          today's gym tracker, until package 1.8
```

Tests sit beside the code they test (`rules.test.ts` next to `rules.ts`); `tests/` holds only what spans the repository.

**The rules of the code:**

1. `core` is pure. The same inputs always give the same result. The `pure` compiler project (§2) checks `domain/`, `core/`, `content/` and `contracts/` without the DOM or Node, so a screen or storage there does not compile; the dependency test also refuses the clock and chance in them (`Date.now()`, `new Date()`, `Temporal.Now`, `Math.random()`, `crypto.randomUUID()`, `crypto.getRandomValues()`).
2. A screen never writes to storage; it issues a command, which writes in one transaction, whole or not at all. Only `source/data/` reaches the browser's data stores: anywhere else in `source/`, `localStorage`, `sessionStorage`, `indexedDB`, `navigator.storage` and `document.cookie` are lint errors (Practice Desk's "no second persistence path"). Cache Storage stays free for the service worker's copy of the app's own files.
3. Every kind is declared once, in `domain/`.
4. Dependencies point one way: `ui` → `app` → `core` → `domain` ← `data`. A test reads the import graph and fails on a wrong arrow. The graph is the compiler's own (`tsc --listFilesOnly --explainFiles`), so type-only imports, re-exports and dynamic imports count. The layers (`tools/layers.ts`; the test is `tests/dependency-direction.test.ts`):

   | Layer | Where | May import |
   |---|---|---|
   | contracts | `contracts/` | nothing |
   | domain | `source/domain/` | contracts |
   | content | `content/` | domain, contracts |
   | core | `source/core/` | domain, contracts |
   | data | `source/data/` | domain, contracts |
   | app | `source/app/` | core, domain, content, contracts |
   | ui | `source/ui/` | app, core, domain, contracts |
   | worker | `source/worker/` | core, domain, contracts |
   | entry | `source/main.ts`, `source/boot.ts`, `source/root.ts`, `source/temporal-fallback.ts` | ui, app, core, data, domain, contracts |
   | tooling | `build/`, `tools/`, `tests/`, every `*.test.ts` | anything |

   App code imports no package, nothing from `legacy/` and no tooling, and a file in no layer fails. The one exception is the Temporal fallback, which only `source/temporal-fallback.ts` may import (`importedBy` in `contracts/dependency-inventory.ts`).
5. Nothing that can be worked out is stored.
6. Every number lives in `core/rules.ts`. Reference tables live in `content/` with their sources. Numbers that decide what the app does are in `core/rules.ts`; engineering limits and budgets are in `contracts/production-limits.ts` and `contracts/performance-budgets.ts` (§2). Each value's note (unit, reason, source) sits in a separate object (`RULE_NOTES`, `LIMIT_NOTES`), typed so a value without a note does not compile, and kept apart so the reasons never ship to the browser. Numbers live where their readers can reach them: `domain/` and `data/` sit below `core/` and cannot import it, so a limit they need belongs in `contracts/` (owner, 7 Dec 2026).
7. Every word on screen comes from the typed word list. `hi.ts` must have every key of `en.ts`, so a missing Hindi word is a compile error. Simple-presentation labels are checked for the word limit. The list is in `source/ui/kit/words/`; English declares the keys and `hi.ts` is typed by them, so a missing or extra key fails to compile. Simple labels are the keys starting `simple.`: each must be plain text (no values, since Simple shows no numbers) of at most `RULES.simpleLabelMaxWords` words, in both languages; a test checks them. The compiler's part is proven on the real file: a probe removes a word from a copy of `hi.ts`, and adds one English lacks, and the compiler must refuse both.
8. Presentations are data.

TypeScript stays strict (TypeScript 7, all current compiler flags), with type-aware linting. The type gate refuses any comment that switches a check off (`@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, lint-disable comments).

**Copied from Ayana, only when a package needs it,** and recorded in `PROVENANCE.md`: small pure helpers (for example the repeat-rule expansion and the quota periods). For the later fasting-days programme: astronomy. Never its screens, words or look.

## 2. Build, hosting and release

- **Toolchain, pinned exactly** (as Study Director's `ts-exp`):
  - Node 26.12.1 (`.node-version`) and npm 12.2.1 (`packageManager`), also in `engines` and in `devEngines` with `onFail: error`, so npm refuses any other;
  - TypeScript 7.0.2;
  - oxlint 1.89.0 with its TypeScript 7 backend 7.0.2005;
  - esbuild 0.25.12;
  - `@types/node` 26.6.11, for the node and browser-test projects (owner, 7 Dec 2026);
  - for tests only (owner, 7 Dec 2026): `fake-indexeddb` 6.2.9 (Apache-2.0), an in-memory IndexedDB that follows the browser's rules, and `playwright` 1.63.0 (Apache-2.0), which drives Chromium;
  - an exact lockfile, with `engine-strict` and `save-exact` in `.npmrc`. npm 12 runs no install scripts; esbuild's is refused in `allowScripts` and is not needed.

  Nothing in the toolchain ships to the browser. **One runtime dependency ships:** `temporal-polyfill` 1.0.9 (MIT, with `temporal-utils`), the fallback for browsers without Temporal (owner, 7 Dec 2026). `source/main.ts` imports it only where `Temporal` is missing, so it is a chunk of its own, outside the app shell, which a browser that has Temporal never fetches. `npm run toolchain` (the first step of `npm run check`) checks the running Node and npm and every installed version against `contracts/dependency-inventory.ts`, which a test holds equal to `package.json` and the lockfile. The inventory accounts for every package in the lockfile, not only the eight direct ones: what each brings (`undici-types`) and the tools' platform binaries, counted per family, each with its version and licence (Study Director). A test also reads the bundler's own record of what reached the page and finds only this repository's source, and the fallback's packages in their one chunk outside the shell; another holds the whole app but the fallback in the shell, so the shell budget measures the app itself. `npm audit` needs the network, so it is not part of the check; it runs beside it on GitHub (below), and becomes a release check in package 1.7.
- **Continuous checks:** GitHub Actions runs `npm run check` on every push to `working` (`.github/workflows/check.yml`; owner, 7 Dec 2026), on Node from `.node-version`. GitHub's build of that Node brings npm 11.20.0, which `devEngines` refuses for every npm command in the project, so the job first installs the npm that `packageManager` names, from outside the project, and then runs `npm ci`; setup-node's npm cache is off for the same reason. It then installs the headless Chromium that the pinned `playwright` expects, with its system libraries, for the browser journeys. A second job runs `npm audit`. Each action is pinned to the full commit of a release; the job may only read the repository, and the checkout keeps no credentials.
- **One compiler project per environment**, sharing `tsconfig.base.json` with every strict flag:

  | Project | For | Libraries |
  |---|---|---|
  | pure | `source/domain/`, `source/core/`, `content/`, `contracts/` (rule 1; owner, 7 Dec 2026) | ES2022 + Temporal |
  | browser | The rest of `source/`: the app | ES2022 + Temporal + DOM |
  | service-worker | `source/worker/`: the worker | ES2022 + Temporal + WebWorker |
  | node | `build/`, `tools/`, `tests/` and the other `*.test.ts` | ES2022 + Temporal + Node 26 |
  | browser-test | `tests/browser/`, and the `*.test.ts` of `source/data/`, `app/`, `ui/` and the entry: tests that run browser code from Node (package 1.2) | ES2022 + Temporal + DOM + Node 26 |

  Temporal's types come from TypeScript's own `ESNext.Temporal` library; Node 26 and current browsers have Temporal built in. Each file has one home project, decided by where it lives (`tools/projects.ts`). A root `tsconfig.json` lists the five as references, for editors and the type-aware linter; it checks nothing itself. `legacy/` keeps its own project until 1.8. The base includes what lets Node 26 run the TypeScript files directly, with no build step for tooling: `erasableSyntaxOnly`, `verbatimModuleSyntax` and `allowImportingTsExtensions`.

  `build/typecheck.mts` lists every first-party `.ts` file and fails on any file no project checks, so nothing slips in unchecked. It also fails on a file its home project does not include, on JavaScript outside `legacy/`, and on a suppression comment; then the native compiler checks the five projects side by side. `build/lint.mts` runs oxlint's type-aware rules once per project, with that project's types; warnings fail.

  Negative probes prove that the type, lint and dependency gates really fail on the faults they guard. They are in `tests/probes.test.ts`, each beside a clean twin that must pass:
  - per project, faults its libraries or strict flags must catch: a screen, a worker API or `process` where they do not belong; in pure code also storage, `toSorted` beyond ES2022, an unchecked index, an `undefined` optional property, an implicit `any`, an index-signature property read with a dot, an `enum`, an unused local and a missing return;
  - per project, a floating promise the linter can see only with that project's types (DOM, WebWorker or Node; browser-test needs both DOM and Node); in pure code also `any`, a loose condition, a misused promise, an unsafe call and a non-exhaustive switch. The clean twins use Temporal, so a project that loses it fails;
  - a small repository with wrong arrows of every kind: type-only, dynamic, re-export, and a package;
  - the app's own type guarantees, on copies of the real files, each broken one way: a Hindi word missing or extra, a rule or limit without its note, a budget with neither a measurement nor a to-do. The unbroken copy must pass;
  - storage reached from `ui/`, `app/` and the entry, which the linter must refuse, and from `data/`, which it must allow. oxlint reads override paths from its config file's folder, so this probe is a small repository with the real config copied in.
- **Executable contracts** in `contracts/` (Study Director's pattern), read by code and tests alike:

  | File | Holds |
  |---|---|
  | `canonical-identities` | Database, store and key names |
  | `format-ledger` | The one supported set of formats |
  | `data-architecture` | Each family's class: canonical, derived, operational or device-only |
  | `production-limits` | Caps on counts and sizes |
  | `performance-budgets` | Each budget with its reason |
  | `dependency-inventory` | Every dependency, and why it is there |
  | `browser-features` | The browser features the app cannot start without, each with its reason |

  Prose describes them; the files are the authority.
- **An early boot script**, inline in the HTML shell and checked like the rest, runs before anything opens storage. It reads the startup mirror (theme, language, scale, presentation, active profile) and sets the profile scope, so the first paint has no flash ([DATA §2](DATA.md)).
  - It is `source/boot.ts`, bundled into one minified classic script and inlined first in `<head>`, before the stylesheet; at most 3,000 bytes (`production-limits`).
  - It reads the mirror through `data/` with `domain/`'s codec, works out the first paint in `core/`, and sets `lang`, `data-theme`, `data-mirror`, `data-presentation`, `data-profile-scope` and the `--scale` property on `<html>`. The app reads them back and checks them again.
  - A newer version's mirror is held, not used; a missing or unreadable one gives the first-run defaults (English, the device's theme, the base size), and no profile is guessed from it. Start-up then sets the page again from the databases, repairs the mirror from them, and leaves the page naming no profile the device's database has not confirmed (package 1.2).
  - The profile id must have its exact form (`prof_<name>_<time>_<random>`, Study Director's pattern, in `contracts/canonical-identities.ts`), because it becomes part of a database name; `domain/profile-id.ts` gives it a type that only the check can produce.
  - `tests/boot.test.ts` runs the very bytes the page inlines, in a sandbox that holds only `localStorage` and the root element, through a usable, absent, newer, damaged and blocked mirror.
- **Build:** esbuild (already used), ES modules with code splitting, so each screen and the library load only when used. Each screen is a chunk of its own, fetched the first time it opens (package 1.3), and the Temporal fallback another; the build test holds that nothing else arrives later, and the shell budget counts the shell with Today's chunk. `npm run build` writes `dist/`: the page from `source/shell.html` with its title from the word list and the boot script inline, the stylesheet, and the app as hashed modules. The build refuses a page that loads anything from elsewhere or carries any inline script but the boot script, and gives the same bytes every time.
- **Offline:** a hand-written service worker of about a hundred lines: the app shell first, then each screen's files and the library as they are first used. The service worker is never a data authority (Study Director); an update waits for pending writes before it reloads, and messages crossing a worker boundary are validated.
- **Installable:** a web app manifest with icons. It opens straight into the person's Today.
- **Updates:** a new version waits for a reload, and one calm line says it is ready.
- **Output** goes to `dist/`, never committed.
- **Hosting:** a Firebase project of its own, staged by `build/stage-firebase.mjs` (modelled on Study Director), with hosting headers and a local launcher. `release.config.mjs` is the only source of release identity. The owner deploys by hand.
- **What goes:**
  - the single-file `index.html` build and its byte-equality check;
  - the CDN links;
  - the smoke tests tied to the single file.

  The pure-logic tests of `tests/core.test.mjs` move with the code they test. Package 1.1 moved all of these into `legacy/`, where they still run (`npm run legacy:verify`) until 1.8 removes them.
- **A start-up check** names any missing browser feature and asks for an update rather than failing silently. The features the app cannot start without are in `contracts/browser-features.ts` (IndexedDB, Temporal after its fallback, Web Crypto's `randomUUID` and `getRandomValues`, `Intl.Segmenter`); start-up probes them before it opens any storage (package 1.3). Web Locks, `BroadcastChannel`, `localStorage` and persistent storage are used where present and never required.
- **Copy diagnostics** (Study Director, Practice Director): in More, one button copies plain text for whoever is helping. It holds the app's release, storage health, persistence status, counts per kind and the last 200 errors, and never any content (no foods, names or notes). It is how a problem on your mother's phone gets to you.

## 3. How the building is run

### The documents

Recorded thoroughly, as the owner asked:

| Document | Holds |
|---|---|
| `docs/MASTER_PLAN.md` | Start here: what the redesign is, and the reading order |
| `docs/PLAN.md` | What the app does, per person and presentation |
| `docs/DATA.md` | The kinds of data, the envelope, storage, the write path |
| `docs/NUTRITION.md` | The nutrient model, sources and licences, targets |
| `docs/CHECKS.md` | Every plan check, with its source and thresholds |
| `docs/BUILD.md` | Code shape, rules of the code, build, hosting, release, how sessions run |
| `docs/DECISIONS.md` | The decision log, with reversals, history and references |
| `docs/STATUS.md` | Where the building stands, the work packages, what waits on the owner |
| `docs/ARCHITECTURE.md`, `docs/DATA_AND_STORAGE.md` | Today's code, until package 1.8 retires them |

The documents are the authority. If code and a document disagree, a session says which is wrong. When behaviour changes on the owner's word, the document changes in the same commit.

### A session's routine (Study Director's five steps)

1. **Audit:** confirm the branch, HEAD and any local edits. Read `AGENTS.md`, `docs/STATUS.md`, the package's objectives and the documents it names, the affected source and its tests. Name the outcome and the invariants at risk before editing.
2. **Analyse:** choose the simplest sound design that covers the whole outcome, including failure paths and the callers it touches.
3. **Implement:** finish the agreed scope end to end. Fix evident bugs met on the way, and say so.
4. **Verify the objectives:** trace each one through its entry point, source and callers. Use the least expensive check that would actually fail if the outcome were wrong; a check that cannot fail protects nothing.
5. **Targeted QA:** run the checks for the surfaces changed, add regression protection where a contract changed, and repair failures. Never weaken a test, budget or gate to turn a result green.

**Evidence and honesty:**

- `docs/STATUS.md` records each package's result against the commit and the command that proved it, saying which checks ran.
- A package with an open objective is recorded as **partial**, with what passed, what failed and what remains.
- One place owns each fact: this file owns procedure, STATUS owns current state, the topic documents own contracts, and DECISIONS owns policy. Link; don't repeat.
- Keep a short active entry in STATUS and a temporary scratch list outside the repo. Commit coherent checkpoints, distinguishing them from verified closure.

A session stops and asks when:

- documents contradict each other;
- a new dependency seems needed;
- a stored format would change after real use;
- anything would delete data;
- content it needs does not exist.

### Done means

- Types, lint, the dependency test, unit tests and the budgets pass: `npm run check` runs every gate in order (toolchain, typecheck, lint, test, build, then the legacy app's verify) and stops at the first that fails.
- Screens are looked at in three widths and both themes.
- Every control works by keyboard, shows focus, has a name, and is at least 44 px to touch.
- Nothing worked out is stored, and nothing is written except through a command.
- For Simple: a real try with your mother.

### Budgets

| Measure | Budget |
|---|---|
| Tapping the icon to a usable Today, offline, after the first visit | Under 1 second on a phone |
| Any tap to a visible response | Under 0.1 second |
| Working out a year of facts | Under 0.2 second on a phone |
| App shell and Today, compressed | Under 150 KB |
| One person's data after a year | Under 5 MB |

Each budget has a test. The harness is `tools/budgets.ts`, run by `tests/budgets.test.ts`: every budget is measured, measured in Chromium by a browser test the harness names (which judges it with the harness's own `judge`), or reported as to-do, naming the package that brings what it measures; the type makes a budget with none of these a compile error. The limits themselves are in `contracts/performance-budgets.ts`. A test that times the app in a browser runs alone, after the rest (`build/test.mts`), so other tests do not compete for the CPU. Tap response is measured with the CPU slowed four times, as on a phone (package 1.3).

### Tests follow what is at stake

**Principles** (from Ayana's and Study Director's test guides):

1. **Test what someone relies on, not how the code is arranged.** A test is named for the rule it keeps.
2. **Prefer laws to examples:**
   - a round trip (write, read, write again);
   - a partition (every fact belongs to exactly one day);
   - a sum (nutrients add up);
   - an identity (add then undo leaves no trace).
3. **Check relations, not magic numbers.**
4. **Run the real thing, fake only the edges:** the real commands and data layer over an in-memory IndexedDB in Node, plus the real app in a browser. The fakes are IndexedDB in Node and the clock.
5. **Be deterministic:** a pinned clock and time zone, seeded generators, waits for conditions, never for time.
6. **A test must fail for the bug it guards:** break the code and watch it fail.
7. **Test failure part-way:** writes that fail, and writes that commit but whose verification fails, must leave newer work intact.

| Code | Test |
|---|---|
| Pure logic (plan, nutrition, checks, training, search) | Node's test runner, with fixtures |
| Storage, commands, undo, format numbers | Tests at the right layer, including failure part-way |
| Each plan check | A fixture that triggers it and one that does not |
| Journeys per presentation | Playwright with Chromium |
| Safari on iPhone and iPad | The owner, from a short list at each phase's end |

Tests run with Node's runner (`npm test`), in the time zone `Asia/Kolkata`.

## 4. Appendix: what exists today

Health Director at commit `b0d5269` (branch `working`). It began as **Plate Log**, written by the owner's friend. Since package 1.1 it lives in `legacy/`, and the paths below are relative to it.

- **What it is:** strict TypeScript 7 in `source/`, bundled by esbuild (`build/build.mjs`) into one self-contained `index.html`. Data is stored in `localStorage` under `platelog.v1`. Chart.js 4.4.1 and the Space Grotesk font come from CDNs.
- **The data:**
  ```ts
  {
    ex: { [exerciseName]: { g: muscleGroup, logs: [{ d, w /*kg*/, r, wu?: 1, rpe?, note? }] } },
    plan: { 0..6 /*Mon..Sun*/: { t: title, x: exerciseNames[] } },
    body: [{ d, bw? /*kg*/, waist?, chest?, arm? /*cm*/ }],
    unit: 'kg' | 'lb', rest: seconds, theme: 'auto' | 'light' | 'dark',
    sex?: 'm' | 'f', name?: string, ws?: { d, start, end? }
  }
  ```
- **Screens:**
  - **Today:** the stepper cockpit, repeat last set, quick text and voice log, finishing a workout with confetti, and the front/back muscle map. The weekly plan by muscle sits below.
  - **Lifts:** searchable, grouped, collapsible exercise cards with Weight, Volume and Est. 1RM charts, next-session hints, a PR banner.
  - **Body:** measurement charts; Strength Level standards for bench, squat, deadlift and overhead press; Total and DOTS; the pull-up standard.
  - **More:** insights, a clickable 12-week heatmap, name, theme, units, copy/paste backup.
  - **Overlays:** the workout bar, rest timer, log-set sheet with plate calculator, detail sheet, welcome splash.
- **Carried into `core/training` and `ui/art`:**
  - `agg`, `target`, `sug`, `streak`, `e1`, `stdAt`, `pct`, `pctG`, `dotsScore`, `formatPlates`, `parseQuickLog`, `matchQuickExercise`;
  - the strength tables, DOTS coefficients and pull-up thresholds;
  - the procedural body SVG and region maps;
  - the muscle groups and colours;
  - about 90 library exercises;
  - the quotes.
- **Known debts:**
  - every change redraws every tab;
  - charts depend on a CDN;
  - backup is copy/paste only;
  - exercises are matched by exact name;
  - font sizes are fixed in px;
  - every string is English;
  - there are no print styles.
