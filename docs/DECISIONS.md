# Decisions

What was decided, reversed and left out, and why; how the plan was made; and the reference repositories. Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. Decisions

### The decision log

Newest last. Reversals are marked.

| Date | Decision |
|---|---|
| 1 Dec 2026 | Plan from scratch. The uploaded planner HTML was only an illustration and is set aside (Appendix B). |
| 1 Dec 2026 | One app for many people, each with a presentation of their own ([PLAN §5](PLAN.md)). |
| 1 Dec 2026 | Your mother's experience comes first. Hindi only for her, never side by side with English. |
| 1 Dec 2026 | Your friend keeps the **same layout in the new look**. |
| 1 Dec 2026 | **Cheer** (streak flame, confetti, PR banner) is an optional setting, **Lively by default for everyone**. For your mother, confetti comes only when her whole day is kept. |
| 1 Dec 2026 | Nutrient sources: ICMR-NIN 2020 for targets, IFCT 2017 for Indian foods, USDA FoodData Central for gaps. Each licence is checked before any of its data is bundled. |
| 1 Dec 2026 | **Hosting on Firebase,** in a project of its own, separate from Study Director. The owner deploys by hand, and credentials never enter the repo. |
| 1 Dec 2026 | The single generated `index.html` is **replaced by a built, installable, offline web app**. |
| 1 Dec 2026 | **IndexedDB is the main database.** `localStorage` holds only disposable or device-only things ([DATA §2](DATA.md)). |
| 1 Dec 2026 | Keep **Copy backup / Restore** in the Gym presentation's More screen until a real backup system exists. |
| 1 Dec 2026 | Code may be copied from Ayana (owner's permission), recorded in `PROVENANCE.md`. |
| 1 Dec 2026 | Modern browsers only; every device in use is from 2022 or later. |
| 1 Dec 2026 | Fasting days across the Hindu calendar: wanted, as a separate programme ([PLAN §14](PLAN.md)). |
| 7 Dec 2026 | **No hero.** Reverses the hero decisions of 1 Dec. Instead, the slot or exercise that is due now leads Today, drawn larger. |
| 7 Dec 2026 | **No one-line reader (+ bar) for now.** Logging food is one tap on a planned choice, or a food search that forgives spelling. A reader is reconsidered only once the app is fully functional, if ever. |
| 7 Dec 2026 | **Data model: Practice Director's kinds** (library, records, facts, worked out), **plus three ideas from Ayana**: repeat rules with quotas; occurrences keyed by plan item and day; whole-number quantities. |
| 7 Dec 2026 | **Dropped from Ayana:** the links store and roles, change stamps, conflict tracking, merging, change history, learning data, history compaction. |
| 7 Dec 2026 | Every record carries a format number. Data written by a newer version is left untouched (Study Director). |
| 7 Dec 2026 | **Undo is simple** (Practice Director): undo the last action for a few seconds, from memory, and edit any record afterwards. |
| 7 Dec 2026 | Each person's data is kept separate from the start. The person switcher is deferred. |
| 7 Dec 2026 | Keep the `localStorage` startup copy (no flash at startup) and the cleared-database marker. |
| 7 Dec 2026 | Safety-net snapshots are deferred. |
| 7 Dec 2026 | **The Calendar library is not copied in now.** Reverses the 1 Dec decision to copy it. Reasons in [PLAN §11](PLAN.md). Repeat rules keep the shape of the calendar standard, so Calendar's views can be added later if the Care presentation needs them. |
| 7 Dec 2026 | **No built-in `Temporal` dates.** Reverses the 1 Dec decision. Every date here is a local day or time in India, so `Intl` and small helpers suffice. |
| 7 Dec 2026 | **Three presentations:** Gym, Everything, Simple, defined as data. **One look, light and dark**, with no per-person skins. **Care is definitely coming**, slightly later (phase 5). |
| 7 Dec 2026 | Keep the For family door, "set up for someone else", the word-limit checks and the English/Hindi word list. |
| 7 Dec 2026 | **Nutrients: broad and robust from the start** ([NUTRITION §1](NUTRITION.md)). Plan checks: robust but not burdensome, as a registry of sourced rules ([CHECKS §1](CHECKS.md)). |
| 7 Dec 2026 | Exercise library and the jointed SVG figure: definitely. |
| 7 Dec 2026 | **Charts: looks decide.** Our own SVG charts by default; a charting library only if a chart cannot look right without one ([PLAN §12](PLAN.md)). |
| 7 Dec 2026 | **Your friend's old data:** no import is owed, and the code is never bent for migration. He is flexible. |
| 7 Dec 2026 | Code rules kept: pure core, commands only, one table of kinds, nothing worked out is stored, one rules file, a dependency-direction test. |
| 7 Dec 2026 | **"Instant, then true":** a tap shows at once and is saved behind it. |
| 7 Dec 2026 | **Reminders: simple but effective** ([PLAN §11](PLAN.md)). |
| 7 Dec 2026 | **No design boards up front.** The design system is built straight in code and reviewed on real screens ([PLAN §13](PLAN.md)). Everything else is written down thoroughly. |
| 7 Dec 2026 | Firebase hosting, one file for release identity, self-hosted fonts, tests matched to what is at stake: kept. |
| 7 Dec 2026 | Everything deferred is noted in [PLAN §14](PLAN.md), so none of it is lost. |
| 7 Dec 2026 | **Phase 0:** the master plan is split into PLAN, DATA, NUTRITION, CHECKS, BUILD, DECISIONS and STATUS, and `MASTER_PLAN.md` becomes the start-here page. `BUILD.md` is used rather than `ARCHITECTURE.md`, which still describes today's code until phase 1 ends. |
| 7 Dec 2026 | **Licences checked** ([NUTRITION §2](NUTRITION.md)): USDA FoodData Central is public domain (CC0) and may be bundled. IFCT 2017 and ICMR-NIN 2020 need NIN's written permission before any of their values are bundled. EFSA values may be reused with acknowledgement. The nutrient model stays source-agnostic. |
| 7 Dec 2026 | Nutrient amounts are stored per 100 g edible portion, as whole numbers of J, mg, µg or ng ([NUTRITION §3](NUTRITION.md)). |
| 7 Dec 2026 | NIN permission **deferred** (owner). For Indian values meanwhile, a **personal-use data pack** kept privately and imported on family devices, never in the public repo or app ([NUTRITION §2](NUTRITION.md)). |
| 7 Dec 2026 | Interim targets from **EFSA**, plus values the owner supplies as the doctor. |
| 7 Dec 2026 | Package 1.1 moves today's app into `legacy/` (owner: yes). |
| 7 Dec 2026 | **Lessons from Study Director's `ts-exp` (its main line), Practice Desk, Revision Director and Ayana's tests** are adopted, as listed in [REFERENCES.md](REFERENCES.md): the pinned toolchain and per-environment compiler projects, executable `contracts/`, the early boot script, data rules (unknown is not empty, newer work never overwritten, derived only from complete inputs), strict-durability writes, the change clock, copy diagnostics, the five-step session procedure with evidence, and the test principles. Backups and sync, when built, follow Study Director's engine. |
| 7 Dec 2026 | **Study Director's new backup and sync design** read (`Sync` branch `docs/sync-design.md`; the backlog's "Backup and sync review"; Practice Director's `SD` branch). Sync and backups, when built, follow it, with this app as the engine's third consumer. |
| 7 Dec 2026 | **The data is ready for the sync engine from day one** (owner: yes; DATA §2). Every kind declares its sync shape; each device keeps a change counter; every record and fact carries a `rev` version vector from format 1; the write path accepts observers that join its transaction; the storage-health marker is the engine's recovery marker; and the profile id doubles as the library id. Deletion records and the to-send list come with sync itself. |
| 7 Dec 2026 | Development-only test tools `fake-indexeddb` and `playwright` approved (never shipped). Home-screen name: "Health Director", short name "Health". |
| 7 Dec 2026 | Firebase project id **`thehealth-director`** (address `thehealth-director.web.app`); the app's name stays "Health Director". A project id cannot be changed after creation. |
| 7 Dec 2026 | **The app is named SwasthOS** (स्वस्थ, "healthy"), as both its full name and the name under the home-screen icon. The Firebase project id is **`swasthos`** (address `swasthos.web.app`). These replace "Health Director" / "Health" and `thehealth-director`. The repository and the planning documents keep "Health Director" as the project's working name; the legacy app keeps its title until package 1.8 retires it. |
| 7 Dec 2026 | Package 1.1: **`@types/node` 26.6.11** is added as a development dependency, so the node compiler project knows Node 26's API (owner: yes). It never ships. |
| 7 Dec 2026 | Package 1.1: a fourth compiler project, **`pure`** (ES2022 only: no DOM, no Node), checks `domain/`, `core/`, `content/` and `contracts/`, so the compiler itself keeps screens and storage out of the pure code ([BUILD §2](BUILD.md); owner: yes). |
| 7 Dec 2026 | **Storage names use `swasthos`** (owner): the device database `swasthos`, each person's `swasthos~<profile id>`, and the `localStorage` keys `swasthos.startup-mirror`, `swasthos.device-only` and `swasthos.storage-health`. They replace the `health-director` names before any data was written under them, so nothing moves. |
| 7 Dec 2026 | **Numbers live where their readers can reach them** (owner, on the session's recommendation; AGENTS rule 6, [BUILD §1](BUILD.md) rule 6). Numbers that decide what the app does go in `core/rules.ts`. Engineering limits and budgets go in `contracts/`, because `domain/` and `data/` sit below `core/` and may not import it, while every layer, test and tool may read `contracts/`. Every value has its note either way. |
| 7 Dec 2026 | The owner allows sessions to read all of the owner's repositories and branches that they can reach. Package 1.1 read Study Director's `ts-exp` code and Practice Desk's architecture test ([REFERENCES.md](REFERENCES.md)). |
| 7 Dec 2026 | **GitHub Actions runs `npm run check` on every push to `working`** (owner), with `npm audit` as a second job; GitHub Actions is used wherever it is sensible. The actions are pinned to full commits. |
| 7 Dec 2026 | Sessions may read any repository a document refers to, on any branch, read-only (owner): Study Director, Practice Director, Practice Desk, Revision Director, Calendar, Ayana (branch `funny-shannon-2`). |
| 7 Dec 2026 | **Temporal for every date and time** (owner). Reverses "No built-in `Temporal` dates" of the same day: Safari is about to ship it, and the owner prefers it. Days, instants and time zones are Temporal values, stored as text (a day `2026-12-07`; an instant in UTC to the millisecond, `2026-12-07T05:30:00.000Z`, rather than PLAN §9's milliseconds). |
| 7 Dec 2026 | **A fallback for browsers without Temporal** (owner's choice among the options): `temporal-polyfill` 1.0.9 (MIT), so older Safari on iPhone and iPad can run the app. It is the app's one runtime dependency, fetched only where Temporal is missing, as a chunk of its own outside the app shell ([BUILD §2](BUILD.md)). |
| 7 Dec 2026 | Package 1.2: a fifth compiler project, **`browser-test`** (ES2022, Temporal, DOM and Node), for the tests that run browser code from Node: those of `data/`, `app/` and `ui/`, the fake browser, and the journeys in Chromium. The node project keeps no DOM, so tooling cannot reach for it. |
| 7 Dec 2026 | Package 1.2: **the table of kinds ships empty**; each kind arrives with the package that uses it. The write path is proven on kinds that exist only in tests. Profiles and settings, which have stores of their own, are declared on their own. |
| 7 Dec 2026 | **A `legacy` branch** keeps the gym tracker as it was before package 1.1 moved it into `legacy/`: commit `87bebe3`, with `index.html` at the top of the repository (owner: yes). It is a fixed point to go back to; nothing is developed on it. |
| 7 Dec 2026 | **One shape for every amount** (owner): `{ base: 300, unit: 'g', as: { measure: 'katori', count: 2 } }`, a whole number of a base unit with the home measure and count as written, as DATA §1's `Quantity` type has it. It replaces the other example DATA §1 gave, `{ g: 300, … }`, before any amount was stored. Which base units exist is decided with the foods (phase 2). |
| 7 Dec 2026 | Package 1.2: **device ids** take Study Director's form, `inst_<type>_<browser>_<first use>_<random>`, kept in the device's database. **Undo** lasts eight seconds (`RULES.undoSeconds`), as in Practice Director's rules (§12). |
| 7 Dec 2026 | Package 1.3: **a presentation does not carry the language or light and dark.** They are the person's own settings, chosen at first run and in settings; PLAN §5's sketch of `Presentation` drops `lang` and `theme`. A presentation gives its **text size** when chosen (Simple 1.375 times the base, about 22 px, `RULES.simpleScale`), which the person can then change in steps of an eighth (`RULES.textScaleStep`). |
| 7 Dec 2026 | Package 1.3: **screens have addresses** (`#/today`, `#/settings`), so back and forward work and the tab bar is made of links; an address the presentation does not reach goes to Today and is replaced. Each screen is a chunk fetched the first time it opens; the shell budget counts the shell with Today. |
| 7 Dec 2026 | Package 1.3: **first run asks only the language and who the app is for**, as PLAN §5 says; the profile is named "Me" (मैं) until the person names it, since a name is not asked before first use (PLAN §4). |
| 7 Dec 2026 | Package 1.3: **settings basics** are language, light or dark, text size and who it is for. Giving someone one more screen, and changing Cheer or how many numbers appear, wait for the screens and features they change; each is a new setting, not a change of format. The For family door is a quiet link for now; a long press is decided with the owner's mother in phase 2. |
| 7 Dec 2026 | Package 1.3: **the start-up capability check** requires IndexedDB, Temporal (after its fallback), Web Crypto's `randomUUID` and `getRandomValues`, and `Intl.Segmenter` (`contracts/browser-features.ts`); Web Locks, `BroadcastChannel`, `localStorage` and persistent storage are used where present. If the fallback cannot be fetched, the check names Temporal rather than leave the page blank. |
| 7 Dec 2026 | Package 1.3: **tap response is measured in Chromium with the CPU slowed four times**, from the tap to the first frame painted with the answer, for a first-run button, a tab (its screen drawn), a setting and Undo; a test that times the app runs alone, after the rest. |

### Open

Nothing is open. Items waiting on the owner, and the owner's answers, are in [STATUS.md](STATUS.md).

## 2. What is taken from each repository, and what is left

| From | Taken | Left |
|---|---|---|
| **Practice Director** | **Feel:** the app offers and the person decides; recorded as it happens and fixable afterwards; one main thing per screen; plain words, a fact first and then the choice; no guilt; honest numbers. **Data:** the kinds (library, records, facts, worked out, never stored). **Code:** pure core, commands only, one table of kinds, one rules file, a dependency test, budgets, simple undo. **Process:** docs are the authority, packages per session, STATUS for continuity. | The memory schedule and everything exam-specific; the full 43-board design pass; strict no-streak austerity (this app allows tasteful celebration) |
| **Study Director** | Profiles, each person's data kept apart; the idea of presentations; format numbers, and leaving newer data untouched; noticing a cleared database; the `localStorage` startup mirror; self-hosted fonts; Firebase staging and one release-identity file; tests matched to stakes; contrast checks; safe areas | Several skins; Drive sync (later, [PLAN §14](PLAN.md)); its notes, timer and planner |
| **Calendar** | The shape of repeat rules (the calendar-standard subset), and its rule that a calendar shows the app's data and never keeps its own copy, for when its views are added | The library itself, for now ([PLAN §11](PLAN.md)) |
| **Ayana** | Repeat rules with **quotas**; **occurrences keyed by plan item and day**; **whole-number quantities**; "instant, then true"; "tap, don't type; type, don't fill in forms"; how it draws SVG (pure views, layers, arrival in beats, seeded variation, a still frame under reduced motion), applied to exercise figures; its astronomy code, for the later fasting-days programme | The hero; the + bar reader; the links store, change stamps, merging, history, learning data, compaction; built-in `Temporal`; its screens, words and look |

## 3. How this plan was made

1. **1 Dec 2026, first pass (plan only).**
   - Read: Health Director (commit `b0d5269`) and the uploaded `daily_dinacharya_food_movement_planner.html`.
   - Proposed: optional modules inside the current app.
   - Owner's response: the HTML was only an illustration; plan from scratch.
2. **1 Dec, second pass.**
   - Read: Practice Director's product plan, design system, screens and data rules; Study Director's profiles, skins and storage rules; Calendar's data model and integration rules.
   - Saved as the first version of this document (`2dbc9d2`).
3. **1 Dec, Ayana.**
   - Read Ayana's data design, reader and hero (`funny-shannon-2`, `c9b385d`) at the owner's request.
   - Added a sky hero and a one-line reader (`d4d1d70`).
   - The owner then made the hero the app's own (`1e15ebe`).
4. **7 Dec, meta-analysis.**
   - The owner asked for a first-principles review: carry over only what this app needs.
   - Every item was tested ([PLAN §1](PLAN.md)) and given a verdict.
   - The owner settled each verdict. This document is the result.

## 4. Appendix: lessons from the illustration planner

The uploaded `daily_dinacharya_food_movement_planner.html` (about 2,500 lines of plain JavaScript) was an illustration only.

**Ideas kept, in the new form:**

| Planner idea | Becomes |
|---|---|
| Meal slots with several options | Slots and choices |
| "Shuffle" | "Suggest another", fixed by date |
| Kitchen notes | Notes on a plan |
| Physio notes and a safety line | Precautions on an exercise plan |
| A printable week | Later |

**Mistakes not to repeat:**

1. "Done" stored by weekday, not by date, so there was no history. Occurrence keys fix this.
2. Plans pointing at options by position in a list; deleting one moved other days onto different meals. Stable ids fix this.
3. Writes with no guard.
4. An import saved before it was checked.
5. Placeholder text saved as real data.
6. Screen state saved inside the data.
7. Hindi and English side by side on every label.

## 5. Appendix: reference repositories and what was read

| Repository | Commit read | Read | Still useful for |
|---|---|---|---|
| [Practice-Director](https://github.com/oneshubhamt/Practice-Director) (branch `claude/wonderful-newton-9tktim`) | `583b55b` | `README.md`, `CLAUDE.md`, `docs/PLAN.md`, `docs/RULES.md` (sections 1, 7, 12, 13, 15), `docs/DATA.md`, `docs/BUILD.md`, `docs/IMPLEMENTATION.md` (sections 3–5), `docs/ECOSYSTEM.md`, `docs/STUDY_DIRECTOR_IDEAS.md`, `design/README.md`, `design/reference/Design-system.png`, `Main.png`, `Phone-flow.png`, `Today-states.png`, `First-run.png` | Principles, the kinds of data, the rules of the code, the session routine |
| [study-director](https://github.com/oneshubhamt/study-director) (`main`) | `3dc7787` | `AGENTS.md`, `docs/architecture.md`, `docs/areas/ui.md`, `docs/areas/data-and-storage.md`, `source/core/profiles.js`, `build/stage-firebase.mjs`, `release.config.mjs` | Profiles, format numbers, storage health, the startup mirror, Firebase staging, release identity |
| [calendar](https://github.com/oneshubhamt/calendar) (`main`, `@director/calendar` 1.2.0) | `a60c31c` | `README.md`, `docs/ARCHITECTURE.md`, `docs/AYANA_INTEGRATION.md`, `src/core/types.ts`, `src/features/planning.ts`, `src/features/personal.ts`, `src/interoperability/ics.ts`, `src/integration/study-director.ts` | The repeat-rule shape; its views later, for Care |
| `my-ayana` (private, branch `funny-shannon-2`) | `c9b385d` | `README.md`, `ARCHITECTURE.md` (§1–6), `STYLE.md`, `DATA.md` (§1–7), `PARSER.md` (Parts 1–3), `HERO.md` (§1–4, §7, §12–13, §16), `prototypes/`; code `src/domain/graph/recurrence.ts`, `src/application/astronomy.ts`, `src/presentation/hero/` | Repeat rules and quotas, how SVG is drawn, astronomy for the fasting-days programme |
| Health-Director (this repo, `working`) | `b0d5269` | Appendix A | The training logic and muscle art to carry over |
