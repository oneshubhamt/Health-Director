# Health Director

Health Director is a local-first fitness and health planner/tracker (started from **Plate Log**). Its authoritative codebase is written in strict TypeScript 7 under [`source/`](source/) and compiles via [`build/build.mjs`](build/build.mjs) into a single self-contained HTML application ([`index.html`](index.html)) storing workout, body, and settings data locally in browser `localStorage`.

**A redesign is planned and being built in phases:** start at [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md). The rest of this page describes today's code.

The long-term plan is to expand beyond gym lifting into an integrated planner and tracker for **meal planning** and **all physical activity**—including gym workouts, yoga, walking/running, and outdoor activities. See [docs/PLAN.md](docs/PLAN.md) for planned roadmap scope.

## Source layout and build workflow

- **`source/` is authoritative.** Edit application code, styles, and markup only in `source/`.
- **`index.html` is a generated build artifact.** Never hand-edit `index.html` directly; regenerate it with `npm run build` after modifying `source/`.

```text
Health Director/
├── source/
│   ├── app.html             # HTML shell with <!-- HD:CSS --> and <!-- HD:JS --> markers
│   ├── styles.css           # Application stylesheet and theme tokens
│   ├── types.ts             # Strict domain, state, Chart.js, and SpeechRecognition types
│   ├── main.ts              # Application entrypoint (createAppRuntime, bootstrapApp)
│   ├── data/                # Static tables: muscles.ts, exercises.ts, body-svg.ts, standards.ts, quotes.ts
│   ├── core/                # Pure logic & storage: format.ts, storage.ts, state.ts, metrics.ts
│   └── ui/                  # Views & DOM bindings: app.ts, body-standards.ts, charts.ts, dom.ts, lifts.ts, modals.ts, more.ts, muscle-map.ts, theme.ts, today-plan.ts
├── build/
│   ├── build.mjs            # Bundles source/ into single-file index.html (supports --verify)
│   ├── typecheck.mjs        # Enforces tsc 7.0.2 strict checks and oxlint --type-aware (--lint)
│   └── verify.mjs           # Runs typecheck, typed lint, build verification, smoke checks, and unit tests
├── tests/
│   ├── smoke.cjs            # Dependency-free smoke & build-parity checks on source/ and index.html (42 checks)
│   └── core.test.mjs        # node:test unit, data-integrity, and behavioral parity suite (26 tests)
├── docs/                    # Architecture, data/storage, and roadmap specifications
├── package.json             # Node >=22.12.0 ESM tooling scripts and devDependencies
├── tsconfig.json            # Strict TypeScript 7 compiler settings for source/**/*.ts
├── .oxlintrc.json           # Typed lint rules (oxlint + oxlint-tsgolint)
└── index.html               # Generated single-file browser application
```

## Toolchain and commands

Requires **Node.js `>=22.12.0`** and **npm**. Dev tooling (`typescript@7.0.2`, `esbuild@0.25.12`, `oxlint@1.89.0`, `oxlint-tsgolint@7.0.2005`) is declared in [`package.json`](package.json) with zero runtime npm dependencies bundled into the app.

Install devDependencies:

```sh
npm install
```

Build, typecheck, lint, and verify:

```sh
npm run check:types   # Run tsc 7.0.2 (npm run typecheck) + oxlint --type-aware (npm run lint:types)
npm run build         # Compile source/ -> generated index.html
npm run verify        # Run typecheck, typed lint, build --verify byte check, tests/smoke.cjs, and tests/core.test.mjs
npm test              # Run node tests/smoke.cjs && node --test tests/core.test.mjs
```

To confirm `index.html` matches `source/` without modifying disk, run `npm run build:check` (`node build/build.mjs --verify`).

## Run

Open the generated `index.html` directly in a browser, or serve the repository root over HTTP during local development:

```sh
python3 -m http.server 8080
```

> **CDN vs. offline note:** `source/app.html` (and generated `index.html`) loads `Chart.js` (`4.4.1`) from cdnjs and the `Space Grotesk` font from Google Fonts. When offline, typography falls back to system sans-serif and `source/ui/charts.ts` checks `window.Chart` before creating charts so core workout/body logging and backup/restore still work, while charts require network access (or cached/future locally vendored assets).

## Current features

- **Today & Weekly Plan (`#p-today`, `#p-train`):** Day-by-day workout planner by muscle group, active exercise stepper logging, repeat-last-set, quick text/voice set entry, active workout timer bar, finish summary, and an interactive front/back SVG muscle map (weekly volume and recovery views).
- **Lifts (`#p-lifts`):** Muscle-grouped collapsible exercise cards with Weight, Volume, and Est. 1RM charts, next-session progression hints, and PR notifications.
- **Body (`#p-body`):** Body weight, waist, chest, and arm tracking charts plus Strength Level community standards (Bench Press, Squat, Deadlift, Overhead Press, Pull-up, and Total / DOTS).
- **More (`#p-more`):** Training insights, clickable 12-week volume heatmap, display name, theme (`auto` / `light` / `dark`), `kg` / `lb` unit toggle, plate calculator (in the log sheet), and JSON copy/restore backup.

## Documentation

- [Documentation map](docs/README.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data and storage](docs/DATA_AND_STORAGE.md)
- [Product plan & roadmap](docs/PLAN.md)
- [Changelog](CHANGELOG.md)

## Branches

Development happens on `working`; `main` stays stable until changes are intentionally promoted. See [AGENTS.md](AGENTS.md) for contributor and AI agent rules.
