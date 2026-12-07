# Data: what is stored, and how

Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. What is stored

Practice Director's kinds, with Ayana's three ideas.

| Kind | Examples | How it's kept |
|---|---|---|
| **Library** | nutrients, foods, dishes, supplements, exercises, poses, icons, ICMR-NIN tables, strength standards, plans written by family | Versioned files in the repo, shipped with the app; never in anyone's database |
| **Records** | settings (one per key), slots, plan items with repeat rules, own foods, dishes and exercises, targets the doctor sets, profile details, notes | Replaced in place |
| **Facts** | eaten, done, partly, not today (with pain), a set logged, an activity, a body measurement, a workout started or finished | Written once, corrected in place |
| **Worked out** | due, kept and not-today states; rotation; nutrient totals, coverage and averages; check findings; personal records; streaks; muscle volume; what leads Today | **Never stored** |

### The envelope

Every record and fact carries:

| Field | Holds |
|---|---|
| `id` | from `crypto.randomUUID()`; a setting's id is its key |
| `kind` | which kind it is |
| `v` | its format number |
| `at` | when it changed (records) or happened (facts) |
| `rev` | the version vector: for each device that changed it, that device's change counter at the time (§2, "Ready for the sync engine") |
| `day` | facts only: the day it counts on, for the day indexes |
| the kind's fields | its own data |

Dates and times are Temporal values (owner, 7 Dec 2026), stored as text: `at` is an instant in UTC to the millisecond (`2026-12-07T05:30:00.000Z`), `day` a calendar date (`2026-12-07`). Built in package 1.2: `source/domain/envelope.ts`, `kinds.ts` and `time.ts`.

### References and quantities

- A fact that keeps a plan item holds its **occurrence key** (`item:day:slot`).
- **What** it was is a **library or own-item id**, never free text, except an honest "something else" note.
- **Quantities are whole numbers** of a base unit, plus the home measure and count as written: `{ base: 300, unit: 'g', as: { measure: 'katori', count: 2 } }` (300 g, written as 2 katori). This is the one shape for every amount, the `Quantity` type below (owner, 7 Dec 2026). Which base units exist is decided with the foods, in phase 2.
- **Lifted and body weight in whole grams.**
- **Missing is stored as missing.**

### The table of kinds

Every kind is declared once in `domain/`, with its fields, its codec (checked on every read and write) and its format number. Data in a format this version can't read is left untouched and never written over. The app says to update.

The table (`KINDS` in `source/domain/kinds.ts`) starts empty in package 1.2: each kind arrives with the package that uses it, and the write path is proven on kinds that exist only in tests. Profiles and settings are declared on their own (`profile.ts`, `settings.ts`), since they live in their own stores.

### Undo

The last command's inverse is held in memory for a few seconds (`RULES.undoSeconds`, eight, as in Practice Director; "Undo" at the foot of the screen). After that, the record itself can be edited. Undo checks that each entry is still as the command left it, so it never overwrites newer work, and it is a change like any other: the entries it restores get a new `rev`.

```ts
type Text     = { en: string; hi?: string };
type Quantity = { base: number; unit: BaseUnit; as?: { measure: string; count: number } };
type Slot     = { id: string; name: Text; time?: string; kind: 'meal' | 'move' | 'other' };
type Choice   = { ref: string; amount: Quantity };
type Repeat =
  | { type: 'schedule'; every: 'day' | 'week' | 'month'; interval: number;
      weekdays?: number[]; count?: number; until?: string; except?: string[] }
  | { type: 'quota'; per: 'day' | 'week' | 'month'; times: number; until?: string };
type PlanItem = { slot: string; choices: Choice[]; repeat?: Repeat; from?: string; to?: string;
                  by: string; note?: Text };
type Fact     = { occ?: string; what?: string; other?: Text; amount?: Quantity;
                  state: 'done' | 'partly' | 'not-today'; pain?: 0 | 1 | 2 };
```

## 2. Storage: IndexedDB and localStorage

### IndexedDB, the main database

| Database | Stores | Holds |
|---|---|---|
| `swasthos` (one per device) | `profiles`, `device` | The profile list; in `device`, the device marker (this device's id) and the active profile |
| `swasthos~<profile scope>` (one per person) | `records` | Records. Index: kind |
| | `facts` | Facts. Indexes: day; kind and day; occurrence key |
| | `settings` | One entry per setting |
| | `meta` | The library marker (whose database this is: the profile id) and this device's change counter |

The **device id** takes Study Director's form, `inst_<type>_<browser>_<first use>_<random>` (for example `inst_iphone_safari_mj8w2k1c_3f9c2b1e`), so any device can be named ("iPhone · Safari") from its id alone. It is made once, in the upgrade that creates the device's database. A database's layout version (each starts at 1) is separate from its kinds' format numbers; both are in `contracts/format-ledger.ts`.

- **One write path:** a command reads, decides and writes in one transaction, whole or not at all, with every value checked by its kind's codec. Screens never touch the database.
- **Tabs:** writes are serialised with Web Locks (`swasthos` for the device's database, `swasthos~<profile id>` for a person's), and other tabs are told of changes over `BroadcastChannel` (`swasthos.changes`), so two tabs never interleave half a write. The lock is held until the write's storage-health marker and notice are out, so another tab's write cannot come between a commit and its marker.
- **Persistent storage** is requested (`navigator.storage.persist()`) at the first real save. If refused, one plain line explains it.
- **Durable writes** of records, facts and settings ask for `durability: 'strict'` (as Revision Director does); high-frequency operational state uses the browser default.
- **A change clock (epoch)** in `meta`, raised by one in every committed write. It is the basis for "this needs a backup" later (Study Director), and costs one integer now.
- **Creation:** a fresh database creates its stores, its `meta` and its default settings in the same upgrade transaction. Afterwards, a missing `meta` is corruption: start-up stops plainly rather than inventing replacements (Revision Director).
- **Layout version vs. format numbers:** the IndexedDB layout version and each kind's format number are separate. The release string is provenance, never a compatibility gate.

### Ready for the sync engine (Study Director's new design)

Sync is later ([PLAN §14](PLAN.md)), but [Study Director's new engine](REFERENCES.md) expects some things in every app's stored data and write path. **Decided (owner, 7 Dec 2026): ready from day one.**

1. **Each kind declares its sync shape** in the table of kinds: key, fingerprint, shard (`hash`, `month` or `single`), conflict rule (`laterWins` or `review`), whether it keeps tombstones, and `immediate` or `settle` sending. This is metadata only, unused until sync.
2. **A change counter per device** (the change clock above becomes exactly this), raised once per committed save batch.
3. **A version vector `rev: { [deviceId]: counter }` on every record and fact,** from format 1. It costs a few bytes, and avoids a format change on real data later. This is not the dropped Ayana machinery: there is no merging, change history or compaction now, only the stamp the engine needs.
4. **The write path accepts observers that join its transaction** (the engine's `changes.record(tx, kind, key)`), so a to-send list can be added later without touching any command.
5. **The storage-health marker becomes the engine's recovery marker:** data existed, the profile's library id, the device id, and the counter at the last good write.
6. **The profile id doubles as the library id** that a person's second device adopts when it joins.

Deletion records and the to-send list themselves come with sync. Until then, data lives on one device, so nothing can be missed.

### Data rules (from Study Director's data contracts)

1. **Unknown is not empty.** A failed or incomplete read never authorises deleting, cleaning or reporting "nothing there".
2. **Newer work is never overwritten.** Writes check the revision they read; stale completions and replays fail rather than clobber.
3. **Derived state comes only from complete inputs.** Totals, adherence and search are rebuilt from authoritative data, never patched from caches or screen state.
4. **Data this version cannot read is held, not changed.** It is kept out of reads and refused for writes, and the person is told once.
5. **Before sync or backups ship:** deletions must become explicit (a small deletion marker that travels), and destructive operations (clear, restore) must journal a rollback first. Neither is needed while data lives on one device only.

### localStorage, disposable and device-only

| Use | Key | Holds |
|---|---|---|
| **Startup mirror** | `swasthos.startup-mirror` | Theme, language, text scale, presentation and active profile, read by the early boot script ([BUILD §2](BUILD.md)) so the first paint has no flash. It is repaired from IndexedDB, and a test fails if it is ever read as the truth. |
| **This device only** | `swasthos.device-only` | Hints seen, permissions asked |
| **Storage health** | `swasthos.storage-health` | When data was last saved here. If IndexedDB is later found empty while this says data existed, the app says plainly that the browser cleared it. Until backups exist ([PLAN §14](PLAN.md)), there is nothing to restore from, and plans written by family come back from the app itself. |

**Every place data lives is listed once** in a registry, and a test fails on any store or key used without being listed (`tests/storage-registry.test.ts`). The names, with the stores, indexes, channel and locks, are in `contracts/canonical-identities.ts`, which is the authority; every one begins with `swasthos` (owner, 7 Dec 2026).

## 3. Where everything lives

| What | Where |
|---|---|
| App code and styles | Built files on Firebase, cached by the service worker for offline use |
| Fonts | `woff2` files in the repo with their licences, served by us |
| Library content (nutrients, foods, dishes, exercises, plans, reference tables) | `content/` as typed TypeScript or JSON, validated by tests, built into files loaded per screen, cached offline |
| The jointed figure and muscle shapes (drawing code) | `source/ui/art/` |
| Poses and icons | `content/art/` |
| Personal data | IndexedDB per person |
| Personal-use data packs (phase 3, optional) | IndexedDB `packs` store per person, imported from a file the family keeps privately; never in the repo or the public app ([NUTRITION §2](NUTRITION.md)) |
| Startup mirror, device-only choices, storage health | `localStorage` |
| Nothing | CDNs |
