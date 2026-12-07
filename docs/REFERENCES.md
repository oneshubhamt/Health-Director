# What was learned from the other repositories

The owner's other apps are references for learning only. Each lesson is filtered through this app's own needs ([PLAN §1](PLAN.md)). This page records what each repository is, exactly what was read, and what Health Director takes or leaves, with where it now lives. Read the source repository itself only when a work package needs the detail.

All repositories are the owner's, at `https://github.com/oneshubhamt/<name>`. Clone read-only, outside this project.

## Study Director: the most mature engineering

**What it is:** a local-first study planner (plan, timer, review, notes, insights) with backups and sync across devices. **`ts-exp` is its main line:** the strict TypeScript 7 conversion. `main` holds the deployed JavaScript release F36 (`SDVB75F36`), which `ts-exp` will reconcile with and replace as SDVC1.

**Read:**

| Ref | Commit | Files |
|---|---|---|
| `main` | `3dc7787` | `docs/architecture.md`, `docs/areas/ui.md`, `docs/areas/data-and-storage.md`, `source/core/profiles.js`, `release.config.mjs` |
| `ts-exp` | `5805e62` (1 Dec 2026) | `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/TYPESCRIPT.md`, `docs/DATA-CONTRACTS.md`, `docs/typescript/DECISIONS.md`, `docs/VERIFICATION.md`, `docs/BACKUP-ENGINE.md` (shape, engine rules, sync through Drive), `contracts/` (`format-ledger`, `performance-budgets`), the `build/` file list |
| `ts-exp`, code (7 Dec, package 1.2) | `5805e62` | `source/core/persistence.ts` (the installation identity: the device id's form, and reading the device's type and browser) |
| `ts-exp`, code (7 Dec, package 1.1, owner's permission) | `5805e62` | `package.json`, every `tsconfig*.json`, `.oxlintrc.json`; all of `contracts/` (`canonical-identities`, `data-architecture` from the start, `dependency-inventory`, `format-ledger`, `performance-budgets`, `production-limits`); `build/typecheck.mts`, `build/typescript-projects.mts`; `source/host/profile-scope.ts` (its early script); the tests `typescript-gates`, `production-limits`, `format-ledger`, `performance-budgets`, `dependency-assurance` and `profile-scope` under `tests/helpers/verification/` |

**The new backup and sync design (read 7 Dec, after the owner pointed to it):**

| Where | Read |
|---|---|
| `main` `docs/backlog.md` | "Backup and sync review" (owner, 3–4 Nov): Drive's slowness is round trips, not bytes (about six requests per upload, 1–4 s each on a phone). Options run from fewer requests, to one stream per device, to CRDTs. Owner's per-kind requirements. |
| `Sync` branch, `e223012`, `docs/sync-design.md` | The full design: a generic engine shared with Practice Director |
| Practice Director `SD` branch, `c327fff`, `docs/sd/SYNC_PLAN.md` | Its summary, and Practice Director's 17 needs from the engine |

No file named `backup.md` exists in any branch of the owner's repositories that this session could reach.

**The design in brief.** It splits the three jobs one mechanism does today:

- **Sync:** each device overwrites its own small `sync/<device>.changes` file in place. It holds the current value of each record it changed recently, so sending is one request and checking is one listing. There are no turns, upload markers or refusals.
- **Backup and Version History:** today's immutable, verified, content-addressed repository. Each manifest records the vector it covers. Retention is configuration, and a device deletes only files it wrote.
- **Large files:** fixed 2 MiB content-addressed pieces that resume across reloads. Each file kind sets whether it is fetched at once or only when opened.

**The engine is generic.** An app gives it a **table of kinds**. Each kind declares:

- its key, codec and fingerprint;
- its shard: by hash, by month, or single;
- its conflict rule: `laterWins`, `review`, or a function;
- whether it keeps deletion records (tombstones);
- whether changes go at once or after edits settle.

**How changes are tracked:**

- **Change tracking** uses a change counter per device and a small version vector on every record (`{device: counter}`). These detect exactly when both sides changed a record; clocks never decide.
- **A deletion** is a tombstone record that travels.
- **Every save writes its change to a to-send list in the same database transaction.** The app owns the database; the engine joins the app's transaction through a storage port.
- **A recovery marker in `localStorage`** (data existed, library id, device id, counters) means an emptied database never uploads its empty state, and pulls everything back.

**Migration** is a clean cut: export one backup file, import it as the first version.

**What it means for Health Director.** This app would be a third consumer of the engine, like Practice Director: mostly `laterWins` kinds, facts sharded by month, settings per item, with no session or note-merge modules. Some of its shape must be built into stored data from the start, or added later as a format change on real data ([DATA §2](DATA.md), "Ready for the sync engine").

**Architecture in brief:**

- A host composes private modules through narrow capability ports.
- `contracts/` holds executable identities, data classification, limits, format ledger, budgets and dependency inventory.
- Strict TypeScript has one compiler project per environment, and every file must be admitted.
- An early boot script sets the profile scope and presentation before storage opens.
- IndexedDB holds records; OPFS holds file bytes.
- Profiles are scoped storage names.
- Data held in an unknown format is left untouched.
- One backup engine serves the Device Folder and Drive: immutable, verified, content-addressed versions, retention, and safety versions before restore.
- Sync through Drive uses a shared base and three-way, per-item merge, with "kept for review" instead of conflicts.
- Foreground and background work have explicit settlement.
- One notice coordinator.
- A five-step procedure (audit, analyse, implement, verify objectives, targeted QA) with evidence tied to commits.

**Taken:**

| Lesson | Where it lives here |
|---|---|
| Profiles, each person's data kept apart | [PLAN §5](PLAN.md), [DATA §2](DATA.md) |
| Theme picks colour roles; presentation picks appearance | [PLAN §12](PLAN.md) |
| Format numbers; unreadable data held, not changed | [DATA §1–2](DATA.md) |
| Data rules: unknown is not empty, newer work never overwritten, derived only from complete inputs, deletions explicit and journals before destructive work once sync or backups exist | [DATA §2](DATA.md) |
| Change clock (epoch) for "needs a backup" | [DATA §2](DATA.md) |
| Storage health: noticing a cleared database | [DATA §2](DATA.md) |
| Early boot script and startup mirror | [BUILD §2](BUILD.md), [DATA §2](DATA.md) |
| Pinned toolchain; one compiler project per environment; every file admitted; negative probes | [BUILD §2](BUILD.md) |
| Executable `contracts/` | [BUILD §2](BUILD.md) |
| The service worker is not a data authority; updates wait for pending writes | [BUILD §2](BUILD.md) |
| Copy diagnostics with no personal content | [BUILD §2](BUILD.md) |
| Self-hosted fonts; Firebase staging; one release-identity file | [BUILD §2](BUILD.md) |
| Five-step procedure; evidence tied to commit and command; partial closure stated; one owner per fact | [BUILD §3](BUILD.md) |
| Tests follow what is at stake; failure part-way is tested | [BUILD §3](BUILD.md) |
| Backup and sync engine design, for later | [PLAN §14](PLAN.md) |

**Taken in package 1.1, from its code:**

| Lesson | Where it lives here |
|---|---|
| Profile ids in one exact, short form (`prof_<name>_<time>_<random>`), because the id is part of a database name | `contracts/canonical-identities.ts`, `source/domain/profile-id.ts` |
| An unreadable or ambiguous start-up record never becomes "no profile": nothing is guessed, and storage decides | `core/first-paint.ts`; noted for package 1.2 in [STATUS](STATUS.md) |
| The early script tested as it ships, in a sandbox holding only `localStorage` | `tests/boot.test.ts` |
| The dependency inventory covers the whole lockfile (transitive packages and platform binaries too), with version, licence and use; what ships is checked against the bundler's own inputs | `contracts/dependency-inventory.ts`, `tests/contracts.test.ts`, `tests/build.test.ts` |
| `devEngines` with `onFail: error`, beside `engines` | `package.json` |
| Negative probes that check for the intended diagnostic, not just a failure; lint probes for misused promises, unsafe calls and non-exhaustive switches | `tests/probes.test.ts` |
| Compile-time proof of the app's own type guarantees (its `types/checks/`) | Mutation probes on the real files, in `tests/probes.test.ts` |
| `npm audit` before a release | Run by hand in 1.1 (0 findings); a release check from package 1.7 |

**Taken in package 1.2, from its code:**

| Lesson | Where it lives here |
|---|---|
| A device id that says what the device is (`inst_<type>_<browser>_<first use>_<random>`), so any device can be named from its id; an iPad that reports itself as a Mac is told apart by its touch screen. Here the id is kept in the device's IndexedDB database, not in `localStorage` | `contracts/canonical-identities.ts`, `source/domain/device-id.ts` |
| The fail-closed start-up noted in 1.1: a mirror that is there but unreadable, newer or blocked is not a first run, and the device's database names the person | `source/app/start-up.ts`, `source/root.ts`, the journeys in `tests/browser/` |

**Taken in package 1.3, from its code** (`source/core/navigation.ts` at `5805e62`, read for the router):

| Lesson | Where it lives here |
|---|---|
| A route names one of a closed list of screens; anything else is cleaned to the start, and the address replaced rather than pushed, so back does not return to it | `source/ui/kit/routes.ts` (`resolve`) |
| A navigation that a later one overtakes is dropped, never drawn over the newer screen ("superseded") | `source/ui/shell.ts` (a counter raised by every move) |

Left: its history-state positions, workspace reconciliation and host adapters, which serve its several workspaces; this app's screens are flat, so a hash per screen and the browser's own history suffice.

**Left from its code, and why:**

- **Freezing contracts and checking their relations when they load.** Here `as const` makes them read-only to the compiler, and the tests check their relations; freezing would add bytes to the boot script.
- **Explicit file lists per compiler project.** Here each file's project follows from where it lives, and the type gate refuses a file its project does not include.
- **`@ts-expect-error` fixtures for type guarantees.** Here no suppression is allowed anywhere; the probes break copies of the real files instead.
- **A version in each storage key's name.** Here the format number lives in the stored value, under the format ledger.
- **A software bill of materials, and `npm audit` inside every check.** The audit needs the network; the check runs offline.

**Left, and why:**

- **Its private module registry and classic-script host composition.** These exist because it grew from one large host file. A new app uses ES modules with the dependency test.
- **The Wordgard editor, OPFS attachments, notes, timer and Pomodoro.** This app has no such features.
- **The backup engine, now.** It is large and comes when backups do.

## Practice Director: how the owner thinks; the clean code shape

**What it is:** a design-only plan, nothing built yet, for an exam-practice app built from Practice Desk and Revision Director.

**Read** (branch `claude/wonderful-newton-9tktim`, `583b55b`):

- `README.md`, `CLAUDE.md`;
- `docs/PLAN.md`, `docs/RULES.md` (§1, §7, §12, §13, §15), `docs/DATA.md` (§1–4), `docs/BUILD.md`, `docs/IMPLEMENTATION.md` (§1–5), `docs/ECOSYSTEM.md`, `docs/STUDY_DIRECTOR_IDEAS.md`, `docs/DECISIONS.md` (§3–6: reversed, parked, left out, open), `docs/STATUS.md`;
- `design/README.md`;
- the boards Design-system, Main, Phone-flow, Today-states and First-run.

Not read, because they are exam-specific: the memory schedule, papers, scoring and written-answer rules.

**Taken:**

- **The feel:** offers, not orders; recorded as it happens; one main thing per screen; plain words; no guilt; honest numbers.
- **The kinds of data:** library, records, facts, worked out and never stored.
- **The code rules:** pure core, commands, one table of kinds, one rules file, the dependency test.
- **Budgets.**
- **Simple undo,** for eight seconds (its `RULES.md` §12), in `core/rules.ts` from package 1.2.
- **Reminders as events in the phone's own calendar,** because a closed web app cannot ring.
- **Separate web addresses per app.**
- **Its "considered and left out" discipline.**
- **Its parked note** that the phone keyboard's microphone already gives dictation in every text field at no cost. This matters for your mother's later voice idea.

**Left:**

- the custom interface kit's full motion layer, beyond what [PLAN §12](PLAN.md) needs;
- the 43-board design pass;
- the strict no-streaks rule (Cheer is optional here);
- everything exam-specific.

## Ayana: a well-made local-first app

**What it is:** a travel companion (private repo, branch `funny-shannon-2`, `c9b385d`).

**Read:**

- `README.md`, `ARCHITECTURE.md` (§1–6), `STYLE.md`;
- `DATA.md` (§1–7), `PARSER.md` (Parts 1–3), `HERO.md` (§1–4, §7, §12–13, §16);
- `qa/README.md`;
- the prototype's reference pictures.

**Taken:**

| Lesson | Where it lives here |
|---|---|
| Repeat rules with quotas; occurrences keyed by item and day; whole-number quantities | [PLAN §9](PLAN.md), [DATA §1](DATA.md) |
| "Instant, then true"; "tap, don't type; type, don't fill in forms" | [PLAN §4](PLAN.md) |
| How SVG is drawn (pure views, layers, beats, seeded variation, a still frame under reduced motion), for exercise figures | [PLAN §10](PLAN.md) |
| Settings in three tiers, with the startup mirror never read as the truth | [DATA §2](DATA.md) |
| A registry of every place data lives, checked by a test | [DATA §2](DATA.md) |
| Test principles: laws over examples, relations over magic numbers, the real thing with only the edges faked, determinism, tests that fail for their bug | [BUILD §3](BUILD.md) |
| Its astronomy code, for the later fasting-days programme | [PLAN §14](PLAN.md) |

**Left:**

- the hero;
- the + bar reader;
- the graph of links and roles;
- change stamps, merging, change history, learning data and compaction;
- built-in `Temporal` *(later adopted after all, on the owner's word, 7 Dec 2026; none of Ayana's date code is taken)*;
- its screens, words and look.

## Calendar: a generic calendar library

**What it is:** `@director/calendar` 1.2.0 (`main`, `a60c31c`). Read: `README.md`, `docs/ARCHITECTURE.md`, `docs/AYANA_INTEGRATION.md`, `src/core/types.ts`, `src/features/planning.ts`, `src/features/personal.ts`, `src/interoperability/ics.ts`, `src/integration/study-director.ts`.

**Taken:**

- the repeat-rule shape, a subset of the calendar standard;
- the rule that a calendar shows the host's data and never keeps its own copy.

**Left for now:** the library itself ([DECISIONS §1](DECISIONS.md)). Its file export depends on its core, sync and internal modules, so a small writer of our own makes the reminder file.

## Practice Desk: a strict, single-file exam engine

**What it is:** offline mock tests (`52bd494`). Read: `docs/architecture/CURRENT_ARCHITECTURE.md` and `docs/architecture/DATA_CONTRACTS.md`.

**Taken:**

- **One storage interface** for the app (`WorkspaceStore`), with backend details behind it. This app's `data/` layer plays that part.
- **Stale writes from another tab fail closed.**
- **The "Saving… / Saved / Save problem" indicator** is only a projection of the write queue, never a second path.
- **Identity is separate from revision:** a food's id is not its composition's version.
- **No behaviour inferred from a name.** Practice Desk never infers tools from an exam's name; here, nothing about a food or exercise is inferred from its name, only from its declared data and tags.
- **Generated artefacts are never hand-edited.**

**Read in package 1.1** (`52bd494`): `tests/architecture-boundaries.test.mjs`, the model for the dependency-direction test. **Taken:** its "no second persistence path" check, here as a lint rule. Outside `source/data/`, the browser's data stores are lint errors in the app. Of its other checks, vendors behind adapters is covered here by allowing the app no packages at all, and acyclic modules by the `import/no-cycle` lint rule. Its check that everything is reachable from the composition root is left until there are screens to reach.

**Left:**

- frozen copies inside each attempt (Practice Director replaced this with naming the edition; here, totals are worked out from the current library by design);
- the authoring studio;
- the question-bank pipeline;
- FSRS.

## Revision Director: a clean-slate, strict-durability store

**What it is:** a revision scheduler (`main`, `fa4b559`), being redesigned to join Study Director. Read: `docs/ARCHITECTURE.md`, `docs/DATA_AND_STORAGE.md` (start), `docs/DEVELOPMENT_AND_QA.md` (start).

**Taken:**

- **Layout version, document format and release string are three separate things;** the release string is never a compatibility gate.
- **A fresh database creates its stores, metadata and settings in one upgrade transaction;** a missing one afterwards is corruption, not something to recreate.
- **`durability: 'strict'`** for durable writes, with the browser default for high-frequency operational state.
- **Settings are published in memory only after the durable write succeeds.**
- **A note for timed activities later:** pauses and long gaps are not silently counted as active time.

**Left:** the single-file manifest build (this app becomes a multi-file installable app), and its scheduler.

## Others

- **birch** (Rustnote): a Rust, Dioxus and SQLite notes app. Its backup key-authority and byte-format contracts are worth reading when backup encryption is built. Nothing else applies.
- **CAT:** a single-page exam-day playbook. Nothing applies.
