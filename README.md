# Health Director

Health Director is a local-first fitness and health planner/tracker (started from **Plate Log**). It currently runs as a single self-contained HTML application (`index.html`) storing workout, body and settings data locally in the browser (`localStorage`).

The long-term plan is to expand it beyond gym lifting into an integrated planner and tracker for **meal planning** and **all physical activity**—including gym workouts, yoga, walking/running, and outdoor activities.

## Run

Open `index.html` directly in a browser, or serve the repository root over HTTP during local development:

```sh
python3 -m http.server 8080
```

> **Note:** At present, `index.html` loads `Chart.js` (`4.4.1`) from cdnjs and the `Space Grotesk` font from Google Fonts, so charts and web fonts require network access unless cached or vendored later.

## Current features

- **Today & Weekly Plan (`#p-today`, `#p-train`):** Day-by-day workout planner by muscle group, active exercise stepper logging, repeat-last-set, quick text/voice set entry, active workout timer bar, finish summary, and an interactive front/back SVG muscle map (weekly volume and recovery views).
- **Lifts (`#p-lifts`):** Muscle-grouped exercise cards with Weight, Volume and Est. 1RM charts, next-session progression hints, and PR notifications.
- **Body (`#p-body`):** Body weight, waist, chest and arm tracking charts plus Strength Level community standards (Bench Press, Squat, Deadlift, Overhead Press, Pull-up, and Total / DOTS).
- **More (`#p-more`):** Training insights, clickable 12-week volume heatmap, display name, theme (`auto` / `light` / `dark`), `kg` / `lb` unit toggle, plate calculator (in the log sheet), and JSON copy/restore backup.

## Verification

Run the dependency-free smoke check with Node.js:

```sh
node tests/smoke.cjs
```

## Documentation

- [Documentation map](docs/README.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data and storage](docs/DATA_AND_STORAGE.md)
- [Product plan & roadmap](docs/PLAN.md)
- [Changelog](CHANGELOG.md)

## Branches

Development happens on `working`; `main` stays stable until changes are intentionally promoted. See [AGENTS.md](AGENTS.md) for contributor and AI agent rules.
