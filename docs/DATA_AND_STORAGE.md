# Data and storage

> **Today's code.** This page describes the current gym tracker. The redesign is planned in [MASTER_PLAN.md](MASTER_PLAN.md); this page is retired at package 1.8 ([STATUS.md](STATUS.md)).
>
> Since package 1.1 the gym tracker lives in [`legacy/`](../legacy/), and every path on this page is relative to it: `source/` means `legacy/source/`, `build/` means `legacy/build/`, and so on. Its checks run with `npm run legacy:verify` (and as the last step of `npm run check`).

All application state lives locally in browser `localStorage` under the preserved key declared in [`source/core/storage.ts`](../legacy/source/core/storage.ts):

```ts
export const KEY = 'platelog.v1';
```

`build/build.mjs` bundles `source/main.ts` while preserving literal `KEY='platelog.v1'` in the generated `index.html`. No backend server or account exists.

## State shape (`AppState` / `S`)

Defined in [`source/types.ts`](../legacy/source/types.ts) and initialized by `createDefaultState()` in [`source/core/storage.ts`](../legacy/source/core/storage.ts):

```ts
interface AppState {
  ex: Record<string, {
    g: MuscleGroup | string; // Canonical MuscleGroup: 'Chest' | 'Back' | 'Trapezius' | 'Shoulders' | 'Biceps' | 'Triceps' | 'Forearms' | 'Abs' | 'Quads' | 'Hamstrings' | 'Glutes' | 'Calves'
    logs: Array<{
      d: string;    // 'YYYY-MM-DD'
      w: number;    // kilograms (kg)
      r: number;    // repetitions
      wu?: 1;       // present when warm-up set
      rpe?: number; // optional RPE (6-10)
      note?: string;
    }>;
  }>;
  plan: Record<number, { // 0 = Mon .. 6 = Sun
    t: string;
    x: string[]; // exercise names
  }>;
  body: Array<{
    d: string;     // 'YYYY-MM-DD'
    bw?: number;   // kilograms (kg)
    waist?: number; // centimeters (cm)
    chest?: number; // centimeters (cm)
    arm?: number;   // centimeters (cm)
  }>;
  unit: 'kg' | 'lb';      // default 'kg'
  rest: number;           // default 90 (seconds)
  theme: 'auto' | 'light' | 'dark'; // default 'auto'
  sex?: 'm' | 'f';
  name?: string;
  ws?: { d: string; start: number; end?: number };
}
```

## Loading and group normalization

- `loadState()` (`source/core/storage.ts`) reads `localStorage.getItem(KEY)`, parses JSON safely, merges onto `createDefaultState()`, ensures `ex`, `plan`, and `body` exist, and runs `normalizeExercises(state.ex)`.
- `normalizeExercises()` assigns canonical muscle groups from `LIBL` (`source/data/exercises.ts`) for built-in exercises and maps legacy group names via `LEG` (`source/data/muscles.ts`: `'Legs' -> 'Quads'`, `'Arms' -> 'Biceps'`, `'Core' -> 'Abs'`).

## Unit normalization

- Lift weights (`logs[*].w`) and body weights (`body[*].bw`) are **always stored in kilograms (`kg`)**.
- `U(w, unit)` (`source/core/format.ts`, `LB = 2.20462`) converts stored `kg` to the active `S.unit` for display (`lb` rounded to nearest `0.25 lb`; `kg` rounded to `0.01`).
- `K(v, unit)` (`source/core/format.ts`) converts user input back into `kg` (`lb` converted via `v / LB` and rounded to `0.01 kg`) before storing.
- Body circumferences (`waist`, `chest`, `arm`) are stored and displayed in centimeters (`cm`).

## Progression, streaks, and strength standards

- Pure calculation helpers live in [`source/core/metrics.ts`](../legacy/source/core/metrics.ts) (`agg()`, `target()`, `sug()`, `streak()`, `e1()`, `stdAt()`, `pct()`, `pctG()`, `dotsScore()`, `formatPlates()`, `parseQuickLog()`, `matchQuickExercise()`).
- `STD`, `STDL`, `PC`, `LV`, `DOTS_COEFF`, and `PULLUP_THRESHOLDS` live in [`source/data/standards.ts`](../legacy/source/data/standards.ts):
  - `STD` embeds body-weight strength tables (March 2026 Strength Level community thresholds) for `Bench Press`, `Squat`, `Deadlift`, and `Overhead Press` by sex (`m` / `f`), linearly interpolated on the latest logged `bw` (`stdAt()`).
  - Working sets up to 12 reps (`!l.wu && l.r <= 12`) convert to estimated 1RM via Epley (`w * (1 + r / 30)`).
  - `stdExtra()` (`source/ui/body-standards.ts`) computes powerlifting Total and DOTS score (`dotsScore()`) when `Squat`, `Bench Press`, and `Deadlift` are all logged, plus community-wide `Pull-up` added-weight standards (`(bw + l.w) * (1 + l.r / 30) - bw` scored via `pctG()` against `PULLUP_THRESHOLDS`).

## Backup and restore

- `renderMore()` (`source/ui/more.ts`) serializes `JSON.stringify(rt.S)` into `#bk` for manual copy/paste backup.
- Restore in `bindEvents()` (`source/ui/app.ts`) validates JSON via `parseBackupState()` (`source/core/storage.ts`), requiring non-null non-array object payloads for both the root object and `ex`.
- Because `file://` URLs can have origin-isolated `localStorage` depending on browser and path, export a backup before moving or renaming local HTML files.
