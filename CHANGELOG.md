# Changelog

Notable changes to Health Director are recorded here alongside current-state documentation in `docs/`.

## Unreleased

- **Reference study (docs only):** Added `docs/REFERENCES.md` after reading Study Director's `ts-exp` line, Practice Desk, Revision Director and the remaining Practice Director and Ayana documents, and folded the lessons into `BUILD.md`, `DATA.md`, `NUTRITION.md`, `PLAN.md`, `STATUS.md` and `DECISIONS.md` (pinned toolchain and per-environment compiler projects, executable contracts, data rules, change clock, diagnostics, five-step procedure, test principles, personal-use data pack). No application code changed.
- **Phase 0 of the redesign (docs only):** Split the master plan into `docs/PLAN.md`, `DECISIONS.md`, `DATA.md`, `NUTRITION.md`, `CHECKS.md`, `BUILD.md` and `STATUS.md`, with `MASTER_PLAN.md` as the start-here page. Rewrote `AGENTS.md`. Recorded the licence checks (USDA FoodData Central CC0; IFCT 2017 and ICMR-NIN 2020 need NIN's written permission; EFSA reusable with acknowledgement), the nutrient registry, the plan-check registry and the phase 1 work packages. No application code changed.
- **Master plan (docs only):** Added `docs/MASTER_PLAN.md`, the plan for the multi-person redesign, revised from first principles on 7 Dec 2026 (three presentations, day slots with choices, schedules and quotas, a robust nutrient model and plan checks, exercise library and SVG art, simple reminders, IndexedDB per person, Firebase hosting, phases, and a list of what is deliberately deferred). No application code changed.
- **Strict TypeScript 7 conversion:** Modularized the application under `source/` (`app.html`, `styles.css`, `types.ts`, `main.ts`, `data/`, `core/`, `ui/`) with zero runtime npm dependencies while keeping generated single-file `index.html` output and `platelog.v1` compatibility.
- **Tooling & build pipeline:** Added `package.json` (`typescript@7.0.2`, `esbuild@0.25.12`, `oxlint@1.89.0`, `oxlint-tsgolint@7.0.2005`), `tsconfig.json`, `.oxlintrc.json`, and `build/` (`build.mjs` with `absWorkingDir: rootDir` deterministic bundling, `typecheck.mjs`, `verify.mjs`) for strict TypeScript checking, `--type-aware` linting, single-file `index.html` bundling, and verification.
- **Tests & documentation:** Expanded `tests/smoke.cjs` (42 bundle/HTML/source-parity checks), added `tests/core.test.mjs` (26 `node:test` unit, data-integrity, and behavioral parity tests wired into `npm test` and `build/verify.mjs`), and updated `README.md`, `AGENTS.md`, and `docs/` (`README.md`, `ARCHITECTURE.md`, `DATA_AND_STORAGE.md`, `PLAN.md`) to match the TypeScript 7 architecture and build workflow.

## Unreleased (baseline)

- Set up the **Health Director** repository from `Plate Log_ Gym Exercise Tracker.html` (`index.html`), preserving the `platelog.v1` `localStorage` key and adding `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/`, and `tests/smoke.cjs`.
- Updated `<title>` and main `<h1>` from `Plate Log` to `Health Director`.

## Imported Plate Log baseline (2026-12-01)

- **Strength standards & DOTS:** Added Strength Level standards (`Bench Press`, `Squat`, `Deadlift`, `Overhead Press`, `Pull-up`) and powerlifting Total / DOTS calculation on the Body tab (`#std`).
- **Welcome splash & quotes:** Added first-launch name prompt and quote splash (`#wel`).
- **Layout & Today workflow:** Consolidated navigation to 4 tabs (`Today`, `Lifts`, `Body`, `More`) with the weekly plan inline below Today, scrolling day strip, collapsible lift cards, Repeat last set button, and clickable 12-week heatmap day history (`openDay`).
- **Core tracker:** Single-file workout planner, interactive front/back muscle map, stepper/quick/voice set logging, rest timer, plate calculator, lift/body Chart.js charts, insights, and JSON backup/restore.
