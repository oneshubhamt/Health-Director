# Product plan & roadmap

> **Superseded (1 Dec 2026):** the roadmap below is replaced by [MASTER_PLAN.md](MASTER_PLAN.md). This page still describes the completed baseline correctly.

**Status:** Strict TypeScript 7 baseline modularization is complete; product expansion into nutrition and multi-modality activity tracking remains planned future roadmap work.

## Vision

Evolve **Health Director** from a gym-only exercise tracker into a local-first daily planner and tracker for physical health, covering both **training/activity** and **nutrition/meals**.

## Completed baseline

- **Modular strict TypeScript 7 architecture (`source/` + `build/`):** Authoritative source split into `source/types.ts`, `source/data/`, `source/core/`, `source/ui/`, `source/main.ts`, `source/styles.css`, and `source/app.html`, compiled by `build/build.mjs` into the single self-contained `index.html` while preserving `platelog.v1` compatibility and all existing gym/body/standards features.
- **Automated build, verification & test gates:** `npm run check:types` (`tsc` `7.0.2` + `oxlint --type-aware`), `npm run build` / `npm run build:check`, and `npm run verify` (including `tests/smoke.cjs` with 42 smoke/bundle-parity checks and `tests/core.test.mjs` with 26 `node:test` unit, data-integrity, and behavioral parity tests).

## Planned areas of expansion (future roadmap)

1. **Multi-modality exercise planning & tracking** *(future — not yet implemented)*
   - Gym / resistance training *(implemented in baseline)*
   - Yoga & mobility sessions (duration, style/focus, notes)
   - Walking & running (duration, distance, pace/steps, route/notes)
   - Outdoor & recreational activities (hiking, cycling, sports, etc.)
   - Unified weekly planning and activity calendar/heatmap across all movement types

2. **Meal planning & nutrition** *(future — not yet implemented)*
   - Daily/weekly meal planning
   - Meal logging and repeatable staples/templates
   - Optional calorie/macro or habit tracking alongside body weight & training load

3. **Core quality & backlog from baseline** *(unbuilt)*
   - Rest timer integration inside the top workout bar (`#wbar`)
   - Easier plan row deletion (swipe or long-press)
   - Mini trend indicators on collapsed lift cards
   - 7-day rolling average body weight option for strength standards
   - Optional local vendoring of `Chart.js` for strict offline `file://` chart rendering

## Principles to keep

- Local-first storage and transparent JSON backup/restore (preserving compatibility with existing `platelog.v1` workout/body data unless an explicit migration is introduced).
- Authoritative strict TypeScript 7 modules under `source/` compiling into a single self-contained `index.html` without bundling runtime npm dependencies.
- Fast daily logging with minimal friction on mobile.
- Honest metrics with clear separation between logged facts and estimates.
