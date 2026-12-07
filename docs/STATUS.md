# Where the building stands

Kept by each session, at its end. Newest note first. The plan is in [PLAN.md](PLAN.md); how it is built is in [BUILD.md](BUILD.md).

## Now

**Package 1.3 Shell and presentations is done (7 Dec 2026),** on `working` (this entry's commit).

*Proof:* `npm run check` passes on Node 26.12.1 and npm 12.2.1 in about 25 seconds:

| Gate | Result |
|---|---|
| typecheck | 153 TypeScript files admitted (132 new, 21 in `legacy/`); the five projects type-check |
| lint | 132 files, type-aware, no findings |
| test | 285 tests: 283 pass, and 2 budgets are to-do with the package that measures them (1.5, 1.7). The timed test runs alone, after the rest |
| build | boot script 2,710 bytes (limit 3,000); the entry 58,980 bytes; the screens in chunks of their own, fetched when first opened; the Temporal fallback 58,052 bytes |
| budgets | the shell and Today 24,440 bytes compressed of 150,000; **tap response measured for the first time**: the slowest kind of tap 55–73 ms of 100 across runs here, with the CPU slowed four times; one person's heavy year 3,852,511 bytes of 5,000,000 |
| legacy:verify | the gym tracker's own checks, unchanged |

*The promises, in Chromium* (`tests/browser/screens.test.ts`, 17 journeys over the app as it ships):

- **Each preset opens its own screens.** Gym: Today, Lifts, Body, More, and Today with the workout, the muscle map and the week plan. Everything: Today, Food, Training, Body, More, and Today with the slots, the workout and nutrients. Simple: no tab bar, her day in Hindi with every line within the four-word limit, and the For family door to settings and back. Each tab opens its screen, marks itself, and gives its heading focus; an address the presentation does not reach goes to Today, replaced; back and forward move between screens.
- **First run works by touch and by keyboard.** By touch: हिंदी, then Simple, gives her Today, with the profile, its settings (Hindi, Simple, 1.375, the device's theme and time zone) and the mirror saved. By keyboard: Tab and Enter choose English, then Space chooses Gym, and focus follows each step. Nothing is stored until a presentation is chosen, and Back returns to the languages.
- **Settings** show a change at once, save it, and the mirror follows; Undo puts it back. Light or dark, the text size (stopping at its bounds) and arrow keys through a choice work. Moving to Simple gives its screens and size, and one Undo puts both back.
- **Start-up says what it found:** a browser lacking IndexedDB, `Intl.Segmenter` or Web Crypto's `randomUUID` is named and nothing is opened; with Temporal missing and its fallback unreachable, Temporal is named; data the browser removed is said plainly, and Start again leads to the first run; with several people and none chosen, it asks who is using it (by name); a newer version's data says so, and its settings cannot be changed.
- The 1.2 journeys still pass on the new shell; they now share the served site and page helpers (`tests/browser/site.ts`, `pages.ts`).

*Each test fails for its bug* (each break made, watched fail, restored): an unreached address kept; Gym without More; the tab not marked on a move; focus not moved to the new screen; first run's heading not focused; the capability check ignored; a presentation chosen without its size; a Simple section showing a full word; a failed fallback fetch not caught; no For family door; Today ignoring its sections' needs; settings not read back after a write; the undo line never offered; a read-only person's settings left enabled; the choice of person not saved; text-size steps off the grid; and the instant preview removed (caught by the settings journey and by the tap budget, 101.5 ms). Two of 1.2's breaks were redone against the new root: the page keeping the mirror's look, and a first run keeping the mirror's profile; both fail.

*Screens:* first run (both steps), each preset's Today, Lifts and More, settings in English and in Hindi at Simple's size, the undo line, and the unsupported and cleared screens, at 390, 820 and 1440 px in light and dark (78 screenshots). No console errors, no sideways scrolling. The look is the interim one in `base.css` (calm colours with AA contrast, 44 px targets, a visible focus ring) until the design kit (1.4).

*Built:*
- `domain/presentation.ts`: places, Today's sections, number and Cheer levels, and the `Presentation` shape;
- `ui/presentations/`: the Gym, Everything and Simple presets, as data;
- `ui/places/`: the screens and Today's sections, each registered once with its words and the data it needs; Today, More and Settings work, and Food, Training and Body say what they will hold;
- `ui/kit/routes.ts`, `ui/shell.ts`: addresses per screen, the tab bar, notices, the undo line and the For family door;
- `ui/first-run.ts`, `ui/start-screens.ts`: first run, choosing a person, and plain lines for what start-up found;
- `app/commands.ts`: moving to another presentation with its text size, in one write;
- `contracts/browser-features.ts` and the start-up capability check;
- about seventy new words in English and Hindi;
- the budget harness's `in-browser` measurements, with `tests/browser/taps.test.ts`.

*Left for later packages, or to note:*
- **The Hindi words** of first run, settings and the start-up lines await the owner's eye, as the shell's line did in 1.1.
- **Tap response is close to its budget on a busy machine:** 55–73 ms here; 101.5 ms when it ran beside the other browser tests, which is why it now runs alone. If GitHub's runners measure it over 100 ms, the measurement needs a look before anything is changed.
- **Settings:** one more screen, Cheer and how many numbers appear come with the screens and features they change. The For family door is a quiet link; whether it hides behind a long press is for phase 2, with the owner's mother.
- **The profile is named "Me" (मैं):** a name field comes with More in the Gym presentation (1.6), as today's app has one.
- **Notices** (data a newer version saved, a device behind its last save, refused persistent storage) show at the top until closed, each start; "told once" across starts would need the device-only store, which no package has needed yet.
- **Choosing a person** appears only when several people are on a device with none chosen, which the app itself does not do yet (the person switcher is later, PLAN §14).

**Next:** package 1.4.

**The `legacy` branch (7 Dec 2026):** on the owner's word, branch `legacy` on GitHub points at `87bebe3`, the gym tracker as it was before package 1.1 moved it into `legacy/`. Nothing is developed there.

**Package 1.2 Data is done (7 Dec 2026),** on `working` in commit `e89aee1`.

*Proof:* `npm run check` passes on Node 26.12.1 and npm 12.2.1 in about 13 seconds, here and on GitHub:

| Gate | Result |
|---|---|
| toolchain | every tool at its pinned version, now with `fake-indexeddb` 6.2.9 and `playwright` 1.63.0 |
| typecheck | 120 TypeScript files admitted (99 new, 21 in `legacy/`); the five projects type-check |
| lint | 99 files, type-aware, no findings |
| test | 240 tests: 237 pass, and 3 budgets are to-do with the package that measures them (1.3, 1.5, 1.7) |
| build | `dist/`: boot script 2,673 bytes inline (limit 3,000); the app 36,385 bytes; the Temporal fallback 58,052 bytes, in its own chunk |
| budgets | the shell, now with the whole app in it, 13,754 bytes compressed of 150,000; one person's heavy year 3,852,511 bytes of 5,000,000 (77%) |
| legacy:verify | the gym tracker's own checks, unchanged |

*The promises, in Chromium* (`tests/browser/journeys.test.ts`, 15 journeys over the app as it ships and the real data layer, each in empty storage, failing on any page error):

- **A write is whole or not at all:** a command's changes commit together and count once. A command that throws part-way, writes an invalid value, or waits on something outside its transaction leaves the database and the health marker exactly as they were (the last fails with the browser's `InvalidStateError`, and nothing is written). A stale copy from another tab is refused and changes nothing.
- **Newer-format data is left untouched:** a newer note is held (not listed, refused when read) and kept byte for byte beside new writes. A database a newer version laid out opens read-only, and nothing is written to it. Settings in a newer format: the app starts without guessing and writes no mirror. A newer version's mirror is left as it is.
- **The mirror is never read as the truth:** a mirror lying about the look and the person is overruled (the page shows Maa's dark, Hindi, larger page, names her, and the mirror is rewritten); an unreadable mirror is not a first run; a mirror alone names nobody.
- **Undo restores** notes and a setting, and the mirror follows.
- **Two tabs:** 24 saves raced from two tabs all land, each with a counter of its own, and the health marker ends on the last. A theme set in one tab shows in the app open in the other.
- **Temporal:** native in Chromium, and the fallback is never fetched; with Temporal taken away, the fallback is fetched first and the app runs on it.

*Each test fails for its bug* (checked by breaking the code, then restoring it): writes made as they come rather than gathered; the stale check removed; held data read as absent; the page left on the mirror's look; the mirror's profile kept on a first run; the fallback always or never loaded; Temporal used while the modules load (it fails at once, naming the error). Removing the Web Lock passed the journeys, because IndexedDB also serializes the writes, so a unit test now holds another tab's lock and shows a write waits behind it, writing nothing; without the lock it fails.

*Screens:* the shell at 390, 820 and 1440 px, light and dark, on a first run; and after start-up for a person made through the real data layer (Maa: Hindi, dark, 1.375, on light and dark systems; Papa: English, light, on a dark system; Maa again under a lying light/English mirror). The page always followed the person's database. No console errors.

*Built:*
- `source/domain/`: the envelope with `rev`, the codecs, Temporal dates as text, the table of kinds (empty, with held entries), profiles, settings, device ids, markers, the change notice, and the ports between `app/` and `data/`;
- `source/data/`: the device and person databases, the one write path (Web Lock, strict durability, gathered writes, base checks, observers, the change counter), notices between tabs, the startup mirror's repair, storage health, persistent storage;
- `source/app/`: start-up (fail-closed), making a profile, the session with undo, the setting commands, diagnostics without content;
- `source/root.ts`: the composition root, started by `main.ts` once Temporal is there;
- the registry test of every storage name in use; the browser-test project; the fake browser for unit tests; the journeys; the CI step that installs Chromium.

*Left for later packages, or to note:*
- **Screens (1.3 on):** start-up says what it found (`data-start`), but the words for it come with the screens: first run and choosing a person (1.3); the plain lines for data the browser cleared, a database behind this device, held data ("update the app") and refused persistent storage; the Copy diagnostics button in More (1.6; `diagnosticsText` is ready, and takes the release string that 1.7's release identity supplies).
- **Kinds:** none are real yet; the write path is proven on test kinds, and the person-year budget is measured with stand-ins. Each package's kinds re-measure it.
- **Instants are stored as text** (`2026-12-07T05:30:00.000Z`), Temporal's own form, rather than PLAN §9's milliseconds; PLAN and DATA now say so. No real data exists yet, so this is free to change until someone starts using the app.
- **For phase 2, a question for the owner:** DATA §1 writes quantities as `{ g: 300, as: { measure, count } }`, but its `Quantity` type is `{ base, unit, as? }`. One of them must change before the first quantity is stored. *(Settled by the owner the same day: `{ base, unit, as? }` is the one shape, and DATA §1's example now matches it.)*
- **Corrected:** `fake-indexeddb` is Apache-2.0, not MIT as decision F first said; the inventory has it right.
- **Real older Safari** (without Temporal) is for the owner's short list at the phase's end; Chromium with Temporal removed stands in for it here.

**GitHub Actions (7 Dec 2026):** on the owner's word, `.github/workflows/check.yml` runs `npm run check` on every push to `working`, after `npm ci` on Node from `.node-version`, and `npm audit` beside it. Its first run is the proof; see the Actions tab for this commit.

**Package 1.1, follow-up (7 Dec 2026),** on `working` in commit `4540891`. On the owner's word, after reading Study Director's `ts-exp` code and Practice Desk's architecture test ([REFERENCES.md](REFERENCES.md)):

- **Storage names** are `swasthos`, `swasthos~<profile id>` and `swasthos.*` (owner).
- **Numbers** live where their readers can reach them: what the app does in `core/rules.ts`, engineering limits and budgets in `contracts/` (owner; [DECISIONS](DECISIONS.md)).
- **The Hindi line** of the shell is approved (owner).
- **Profile ids** have one exact form (`prof_<name>_<time>_<random>`, Study Director's pattern). They carry a type that only the check produces, and the app checks them again when it reads them back from the page.
- **New checks:**
  - the shipped boot script, run in a sandbox (`tests/boot.test.ts`);
  - the whole lockfile accounted for, 77 packages with versions and licences;
  - only this repository's source reaching the page, by the bundler's own record;
  - `devEngines`, which npm enforces (tried with a wrong Node: install and run both refused);
  - storage only through `data/`, as a lint rule;
  - mutation probes proving the type guarantees on the real files: a Hindi word missing or extra, a note missing, a budget missing;
  - lint probes for misused promises, unsafe calls and non-exhaustive switches.
- **`npm audit`**: no findings (run by hand; it needs the network, so it is not in `npm run check`).

*Proof:* `npm run check` passes in about 8 seconds. Typecheck admits 67 files (46 new, 21 legacy); lint covers 46 files; 112 tests, of which 108 pass and 4 budgets are to-do; the boot script is 2,378 bytes (limit 3,000); `legacy:verify` passes.

*For package 1.2* (Study Director's fail-closed rule): a mirror that is present but unreadable, newer or blocked is not a first run. The active profile comes from the device's database, and nothing is guessed from a damaged mirror.

**Package 1.1 Ground is done (7 Dec 2026),** on `working` in commit `a1954df`.

*Proof:* `npm run check` passes on Node 26.12.1 and npm 12.2.1, in about 5 seconds:

| Gate | Result |
|---|---|
| toolchain | Node, npm and every installed tool at its pinned version |
| typecheck | 64 TypeScript files admitted (43 new, 21 in `legacy/`); the four projects type-check |
| lint | 43 files, type-aware, no findings |
| test | 89 tests: 85 pass, and 4 budgets reported as to-do with the package that measures them |
| build | `dist/`: boot script 2,336 bytes inline (limit 3,000); app 1,470 bytes; stylesheet 468 bytes |
| legacy:verify | the gym tracker's types, typed lint, byte check, smoke checks and 26 unit tests |

*A wrong import arrow fails the test.* Adding `import type { RuleId } from '../core/rules.ts'` to `source/domain/startup-mirror.ts` passed types and lint, then failed the dependency-direction test ("domain may not import core") and stopped `npm run check` at `test`. The file was restored. The negative probes keep four wrong arrows failing for good (type-only, dynamic, re-export, a package), beside faults for each compiler project and the linter.

*Screens:* the empty shell (its name and one line, in the system's colours until the design kit) at 390, 820 and 1440 px, light and dark. Also from the startup mirror: Hindi, dark and text at 1.375 on a light system; light and text at 2 on a dark system; a newer version's mirror (held: first-run defaults); a corrupt mirror (first-run defaults). No console errors, nothing loaded from elsewhere, no sideways scrolling.

*Built:*
- today's app in `legacy/` (`npm run legacy:verify`);
- the layout of [BUILD §1](BUILD.md);
- the pinned toolchain, with a `pure` project beside browser, service-worker and node;
- `contracts/`;
- `core/rules.ts`;
- the word list with the Simple check;
- the startup-mirror codec and reader;
- the early boot script;
- the empty shell, with the build into `dist/`;
- the dependency-direction test;
- the budget harness: the shell measures 2,370 bytes compressed of 150 KB;
- negative probes for each gate.

*Left for later packages, or to note:*
- **1.2:** the mirror's writer and repair, storage health, the databases' layout versions and the kinds' format numbers (the ledger's `layouts` and `kinds` are empty), and the test that every store and key in use is listed. Tests of `data/` over `fake-indexeddb` will need IndexedDB's types, which the node project (Node's libraries, no DOM) lacks: either a test project with the DOM, or the DOM's types in the node project. `fake-indexeddb` and `playwright` (decision F) are not installed yet; they arrive with the code that uses them. *(Built in package 1.2, with a fifth project, `browser-test`, for those tests.)*
- **Budgets still to measure:** one person's year of data (1.2; *measured then*), tap response (1.3), a year of facts (1.5), offline start (1.7).
- **Hindi:** the shell's one line, "नया ऐप बन रहा है।", awaits the owner's eye; package 1.3 replaces it. *(Approved by the owner later the same day.)*
- **The layers:** `ui` reaches the library through `app`, not directly. If the art of 1.4–1.5 needs `ui/art` to read `content/`, that arrow is added in `tools/layers.ts` with its reason.
- **Study Director's code** was not opened this session (adding the repository was refused), so the contracts and the boot script follow [REFERENCES.md](REFERENCES.md) and this folder's descriptions of it. *(Read later the same day, with the owner's permission; see the follow-up above.)*
- **The gym tracker's page** is now `legacy/index.html` on `working`; `main` is unchanged.

**Next:** package 1.2.

**Phase 0 is done (7 Dec 2026):**

- the master plan is split into this folder's documents;
- `AGENTS.md` is rewritten;
- the licences are checked ([NUTRITION.md §2](NUTRITION.md));
- the nutrient registry is specified ([NUTRITION.md §3](NUTRITION.md)).

Next was phase 1, starting with package 1.1.

## Waiting on the owner

| | What | Owner's answer (7 Dec) |
|---|---|---|
| A | NIN permission for IFCT 2017 and ICMR-NIN 2020 | **Deferred.** The personal-use data pack ([NUTRITION.md §2](NUTRITION.md)) is the route meanwhile. |
| B | Interim targets | **EFSA**, plus values the owner supplies as the doctor |
| C | Move today's app into `legacy/` in package 1.1 | **Yes** |
| D | Mother's and sister's content | Given when needed (phase 2) |

| E | **Sync readiness** ([DATA §2](DATA.md), "Ready for the sync engine"): per-kind sync declarations, a per-device change counter, a version vector on every record from format 1, write-path observers, the recovery marker | **Yes: ready from day one** (built in package 1.2) |

| F | **Development-only test tools** (needed by package 1.2): `fake-indexeddb` (Apache-2.0; first written here as MIT), so storage is tested in Node against an in-memory IndexedDB that follows the browser's rules; `playwright` for browser journeys. Neither ships to the browser. | **Yes** (owner, 7 Dec) |
| G | **The name under the home-screen icon** (needed by package 1.7): one name per web address, the same for everyone | **SwasthOS** (owner, 7 Dec): both the full name and the name under the icon. It replaces "Health Director" / "Health". |
| H | **The Firebase project** (needed by package 1.7): the owner creates it and shares its project id; credentials never enter the repo | **Project id `swasthos`** (owner, 7 Dec), so the address is `swasthos.web.app`. It replaces `thehealth-director`. The owner creates the project; package 1.7 confirms the exact id before staging. |

Later, at their own phases: typefaces (1.4, on real screens, after a reading test with your mother); your mother's digits and content, and your sister's exercises (phase 2); your own slots, foods and targets, and the deeper nutrient discussion (phase 3).

Nothing blocks package 1.4. Sessions need Node 26.12.1 and npm 12.2.1 (`.node-version`); where Node 22 is the default, `nvm install 26.12.1`; if `npm -v` is not 12.2.1 (GitHub's build of Node 26.12.1 brings npm 11.20.0), `npm install --global npm@12.2.1` from outside the project; then `npm ci`, and `npx playwright install --only-shell chromium` for the browser journeys.

## 1. Phases

Each phase leaves something usable daily.

| Phase | Delivers | Who can start using it |
|---|---|---|
| **0 Groundwork** | This plan split into the documents of [BUILD §3](BUILD.md). `AGENTS.md` and `CLAUDE.md` rewritten. Licence checks for IFCT 2017, ICMR-NIN 2020 and USDA FoodData Central. The nutrient registry specified. | — |
| **1 Foundations and Gym** | The new project shape ([BUILD §1](BUILD.md)). The table of kinds and the IndexedDB store, per person, with format numbers, the one write path and simple undo. Presentations and the word list. The design kit with its gallery and SVG charts. The **Gym presentation, same layout in the new look**. The installable app, Firebase staging and release identity. | Your friend |
| **2 Your mother** | Slots, choices, schedules, quotas and occurrences. Her plans, hardwired. The Simple presentation in Hindi: one-tap recording, "not today", the pain faces. "Set up for someone else", the For family door, reminders. **Done when she has used it unaided.** | Your mother |
| **3 Food and nutrients** | The nutrient registry; the food library seed; dishes with yield; home measures; supplements. ICMR-NIN targets with the average requirement, RDA and upper limits. Intake with coverage, and 7- and 28-day averages. Food search. The plan-check registry. The Everything presentation. | You, your father |
| **4 Exercise library and art** | The single library, exercise pages, the jointed SVG figure with poses and animation, glowing muscles | Everyone |
| **5 Care** | The Care presentation, a plan builder, plans sent between phones as files and imported, seeing how a plan went | Your sister, you |

Each phase is checked in screenshots at 390, 820 and 1440 px, in both themes and in every presentation it touches. The core logic has tests.

## 2. Phase 1 packages

Each package is one session's work. To start one, write: "Build package 1.N of docs/STATUS.md." A session reads [AGENTS.md](../AGENTS.md), this file, and the documents its package names.

| Package | Builds | Read first | Done when |
|---|---|---|---|
| **1.1 Ground** (done, 7 Dec) | Today's app moved to `legacy/` (approved). The new layout ([BUILD §1](BUILD.md)). The pinned toolchain (Node 26.12.1, npm 12.2.1, TypeScript 7.0.2, oxlint, esbuild) with one compiler project per environment ([BUILD §2](BUILD.md)). `contracts/`. The early boot script. The dependency-direction test. `core/rules.ts`. The typed English/Hindi word list, with the Simple word-limit check. The budget tests' harness. | BUILD | `npm run check` passes on an empty app shell; a wrong import arrow fails the test |
| **1.2 Data** (done, 7 Dec) | The table of kinds with codecs and format numbers. The IndexedDB device and per-person databases. The one write path. Web Locks and `BroadcastChannel`. The `localStorage` startup mirror and storage health. `navigator.storage.persist()`. The registry of storage names. Simple undo. Sync readiness ([DATA §2](DATA.md)): per-kind sync declarations, the per-device change counter, a `rev` vector on every record and fact, write-path observers, and the recovery marker. Copy diagnostics. | DATA | Unit and browser tests: a write is whole or not at all; newer-format data is left untouched; the mirror is never read as the truth; undo restores |
| **1.3 Shell and presentations** (done, 7 Dec) | The router. Registries of places and Today sections. The Gym, Everything and Simple presets. First run (language, who it is for). Settings basics. The start-up capability check. | PLAN §5 | Each preset opens its own screens; first run works by touch and keyboard |
| **1.4 Design kit** | Colour roles (light and dark), type, spacing and motion tokens. Self-hosted fonts. Components. SVG charts (line, bar, spark, ring, band, heatmap, week strip). The development-only kit gallery. | PLAN §12, §13 | The gallery shows every component in both themes and at the Simple scale; contrast checks pass |
| **1.5 Training core** | Today's training logic moved into `core/training` with its tests (agg, target, sug, streak, e1, standards, DOTS, plates, quick log). The roughly 90-exercise library as content. The muscle art in `ui/art`. | BUILD §4 | The existing behaviour tests pass against the new modules |
| **1.6 Gym presentation** | Today's workout cockpit, weekly plan by muscle, Lifts, Body, More (with Copy backup / Restore), rest timer, plate calculator, welcome splash, and Cheer at Lively. All in the new look, with the same layout. | PLAN §7 | Browser journeys pass (log a set three ways, build a day, read a lift card, save a body entry); screenshots looked at by the owner |
| **1.7 Install and hosting** | The manifest and icons. The service worker. The "new version ready" line. `build/stage-firebase.mjs`, `release.config.mjs` and the local launcher. The owner deploys by hand. | BUILD §2 | Installs and opens offline; staging output checked; nothing deploys by itself |
| **1.8 Close** | Owner review of real screens. `legacy/` removed (with the owner's yes). `ARCHITECTURE.md` and `DATA_AND_STORAGE.md` retired. STATUS updated. | — | The owner's friend uses it |

## 3. What the owner still has to supply

**For phase 2, when the time comes:**

- **Your mother:**
  - her slots and usual times;
  - the 2–4 foods she eats in each slot;
  - the precautions to build in;
  - her age, weight and conditions, if targets are to be personal;
  - whether she reads digits as 1-2-3 or १-२-३;
  - her phone's make, for the reminder method.
- **Your sister:** the exercises for your mother, each with dose, schedule or quota, slot and precautions.

**For phase 3:** your own slots, foods and targets, and the deeper nutrient discussion you mentioned.

---
