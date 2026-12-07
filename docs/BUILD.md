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

- **Build:** esbuild (already used), ES modules with code splitting, so each screen and the library load only when used.
- **Offline:** a hand-written service worker of about a hundred lines: the app shell first, then each screen's files and the library as they are first used.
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

### A session's routine (Practice Director)

1. Read `CLAUDE.md`, `docs/STATUS.md` and its package.
2. Say what it will build, and ask what is truly the owner's to decide.
3. Build, with tests beside the code.
4. Prove it: checks pass; screenshots looked at.
5. Update `STATUS.md`, commit, push to `working`.
6. Report: what works, what to try, what was left out, any question.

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
