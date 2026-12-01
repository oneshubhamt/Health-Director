# Changelog

Notable changes to Health Director are recorded here alongside current-state documentation in `docs/`.

## Unreleased (baseline)

- Set up the **Health Director** repository from `Plate Log_ Gym Exercise Tracker.html` (`index.html`), preserving the `platelog.v1` `localStorage` key and adding `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/`, and `tests/smoke.cjs`.
- Updated `<title>` and main `<h1>` from `Plate Log` to `Health Director`.

## Imported Plate Log baseline (2026-12-01)

- **Strength standards & DOTS:** Added Strength Level standards (`Bench Press`, `Squat`, `Deadlift`, `Overhead Press`, `Pull-up`) and powerlifting Total / DOTS calculation on the Body tab (`#std`).
- **Welcome splash & quotes:** Added first-launch name prompt and quote splash (`#wel`).
- **Layout & Today workflow:** Consolidated navigation to 4 tabs (`Today`, `Lifts`, `Body`, `More`) with the weekly plan inline below Today, scrolling day strip, collapsible lift cards, Repeat last set button, and clickable 12-week heatmap day history (`openDay`).
- **Core tracker:** Single-file workout planner, interactive front/back muscle map, stepper/quick/voice set logging, rest timer, plate calculator, lift/body Chart.js charts, insights, and JSON backup/restore.
