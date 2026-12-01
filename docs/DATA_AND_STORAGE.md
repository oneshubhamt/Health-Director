# Data and storage

All application state lives locally in browser `localStorage` under the preserved key:

```js
KEY = 'platelog.v1'
```

No backend server or account exists.

## State shape (`S`)

```js
{
  ex: {
    [exerciseName]: {
      g: 'Chest' | 'Back' | 'Trapezius' | 'Shoulders' | 'Biceps' | 'Triceps' | 'Forearms' | 'Abs' | 'Quads' | 'Hamstrings' | 'Glutes' | 'Calves',
      logs: [
        { d: 'YYYY-MM-DD', w: numberKg, r: numberReps, wu?: 1, rpe?: number, note?: string }
      ]
    }
  },
  plan: {
    [dayIndex /* 0 = Mon .. 6 = Sun */]: {
      t: stringTitle,
      x: string[] // exercise names
    }
  },
  body: [
    { d: 'YYYY-MM-DD', bw?: numberKg, waist?: numberCm, chest?: numberCm, arm?: numberCm }
  ],
  unit: 'kg' | 'lb',
  rest: numberSeconds,
  theme: 'auto' | 'light' | 'dark',
  sex?: 'm' | 'f',
  name?: string,
  ws?: { d: 'YYYY-MM-DD', start: numberEpochMs, end?: numberEpochMs }
}
```

## Unit normalization

- Lift weights (`logs[*].w`) and body weights (`body[*].bw`) are **always stored in kilograms (`kg`)**.
- `U(kg)` converts stored `kg` to the active `S.unit` for display (`lb` rounded to nearest `0.25 lb`; `kg` rounded to `0.01`).
- `K(val)` converts user input back into `kg` before storing.
- Body circumferences (`waist`, `chest`, `arm`) are stored and displayed in centimeters (`cm`).

## Strength standards & DOTS

- `STD` embeds body-weight strength tables (March 2026 Strength Level community thresholds) for `Bench Press`, `Squat`, `Deadlift`, and `Overhead Press` by sex (`m` / `f`), linearly interpolated on the latest logged `bw` (`stdAt()`).
- Working sets up to 12 reps (`!l.wu && l.r <= 12`) convert to estimated 1RM via Epley (`w * (1 + r / 30)`).
- `stdExtra()` computes powerlifting Total and DOTS score when Squat, Bench Press, and Deadlift are all logged, plus community-wide `Pull-up` added-weight standards.

## Backup and restore

- The **More** tab serializes `JSON.stringify(S)` into `#bk` for manual copy/paste backup and validates `typeof d.ex === 'object'` on restore.
- Because `file://` URLs can have origin-isolated `localStorage` depending on browser and path, export a backup before moving or renaming local HTML files.
