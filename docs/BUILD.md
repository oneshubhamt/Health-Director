# Build: the shape of the code, and how it is built and run

Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. The shape of the code

```text
source/
  domain/        the table of kinds: fields, codecs, format numbers
  core/          pure: no screen, no storage, no clock (the date is passed in), no randomness
    rules.ts     every threshold and number, named, with its reason and source
    kernel/      ids, the 04:00 day, dates (Intl and small helpers)
    plan/        slots, choices, rotation, schedules and quotas, occurrences
    nutrition/   composition, dishes, targets, intake, coverage, averages, bands
    checks/      the plan-check registry
    training/    today's metrics (agg, target, sug, streak, e1, standards, DOTS, plates, quick log)
    search/      food search: spelling and sound keys
    derive/      what each screen shows, worked out from records, facts and the library
  data/          IndexedDB and localStorage: the only code that touches storage; the one write path
  app/           commands (the one way anything is written), undo, profiles, presentations, start-up
  ui/kit/        colour roles, components, router, motion, SVG charts, the English/Hindi word list, the kit gallery
  ui/art/        the jointed figure and muscle shapes
  ui/places/     screens: today, food, training (lifts), body, more
  ui/presentations/  gym, everything, simple (data only)
content/         the library: nutrients, foods, dishes, supplements, exercises, plans, reference tables, art
```

**The rules of the code:**

1. `core` is pure. The same inputs always give the same result.
2. A screen never writes to storage; it issues a command, which writes in one transaction, whole or not at all.
3. Every kind is declared once, in `domain/`.
4. Dependencies point one way: `ui` → `app` → `core` → `domain` ← `data`. A test reads the import graph and fails on a wrong arrow.
5. Nothing that can be worked out is stored.
6. Every number lives in `core/rules.ts`. Reference tables live in `content/` with their sources.
7. Every word on screen comes from the typed word list. `hi.ts` must have every key of `en.ts`, so a missing Hindi word is a compile error. Simple-presentation labels are checked for the word limit.
8. Presentations are data.

TypeScript stays strict (TypeScript 7, all current compiler flags), with type-aware linting.

**Copied from Ayana, only when a package needs it,** and recorded in `PROVENANCE.md`: small pure helpers (for example the repeat-rule expansion and the quota periods). For the later fasting-days programme: astronomy. Never its screens, words or look.

## 2. Build, hosting and release

- **Toolchain, pinned exactly** (as Study Director's `ts-exp`):
  - Node 26.12.1 (`.node-version`) and npm 12.2.1 (`packageManager`);
  - TypeScript 7.0.2;
  - oxlint 1.89.0 with its TypeScript 7 backend 7.0.2005;
  - esbuild;
  - an exact lockfile.

  Nothing in the toolchain ships to the browser.
- **One compiler project per environment**, sharing `tsconfig.base.json` with every strict flag:

  | Project | For | Libraries |
  |---|---|---|
  | browser | The app | ES2022 + DOM |
  | service-worker | The worker | ES2022 + WebWorker |
  | node | `tools/` and tests | ES2022 + Node 26 |

  `build/typecheck.mts` lists every first-party `.ts` file and fails on any file no project checks, so nothing slips in unchecked. Negative probes prove that the type, lint and dependency gates really fail on the faults they guard.
- **Executable contracts** in `contracts/` (Study Director's pattern), read by code and tests alike:

  | File | Holds |
  |---|---|
  | `canonical-identities` | Database, store and key names |
  | `format-ledger` | The one supported set of formats |
  | `data-architecture` | Each family's class: canonical, derived, operational or device-only |
  | `production-limits` | Caps on counts and sizes |
  | `performance-budgets` | Each budget with its reason |
  | `dependency-inventory` | Every dependency, and why it is there |

  Prose describes them; the files are the authority.
- **An early boot script**, inline in the HTML shell and checked like the rest, runs before anything opens storage. It reads the startup mirror (theme, language, scale, presentation, active profile) and sets the profile scope, so the first paint has no flash ([DATA §2](DATA.md)).
- **Build:** esbuild (already used), ES modules with code splitting, so each screen and the library load only when used.
- **Offline:** a hand-written service worker of about a hundred lines: the app shell first, then each screen's files and the library as they are first used. The service worker is never a data authority (Study Director); an update waits for pending writes before it reloads, and messages crossing a worker boundary are validated.
- **Installable:** a web app manifest with icons. It opens straight into the person's Today.
- **Updates:** a new version waits for a reload, and one calm line says it is ready.
- **Output** goes to `dist/`, never committed.
- **Hosting:** a Firebase project of its own, staged by `build/stage-firebase.mjs` (modelled on Study Director), with hosting headers and a local launcher. `release.config.mjs` is the only source of release identity. The owner deploys by hand.
- **What goes:**
  - the single-file `index.html` build and its byte-equality check;
  - the CDN links;
  - the smoke tests tied to the single file.

  The pure-logic tests of `tests/core.test.mjs` move with the code they test.
- **A start-up check** names any missing browser feature and asks for an update rather than failing silently.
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

- Types, lint, the dependency test, unit tests and the budgets pass.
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

Each budget has a test.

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

## 4. Appendix: what exists today

Health Director at commit `b0d5269` (branch `working`). It began as **Plate Log**, written by the owner's friend.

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
