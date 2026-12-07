# Architecture

> **Today's code.** This page describes the current gym tracker. The redesign is planned in [MASTER_PLAN.md](MASTER_PLAN.md); this page is retired at package 1.8 ([STATUS.md](STATUS.md)).
>
> Since package 1.1 the gym tracker lives in [`legacy/`](../legacy/), and every path on this page is relative to it: `source/` means `legacy/source/`, `build/` means `legacy/build/`, and so on. Its checks run with `npm run legacy:verify` (and as the last step of `npm run check`).

Health Director's authoritative codebase lives under [`source/`](../legacy/source/) in strict TypeScript 7 (`typescript@7.0.2`), CSS, and an HTML shell template. [`build/build.mjs`](../legacy/build/build.mjs) compiles those sources into a single self-contained deliverable ([`index.html`](../legacy/index.html)). **Never hand-edit `index.html` directly.**

## Source modules (`source/`)

| Path | Responsibility |
| --- | --- |
| `source/app.html` | HTML shell containing Google Fonts + Chart.js CDN tags, `#bv` SVG filter, 13 required landmark IDs, 4 `data-t` tabs, and `<!-- HD:CSS -->` / `<!-- HD:JS -->` markers. |
| `source/styles.css` | Application stylesheet, CSS custom properties, light/dark themes, SVG muscle map animations, strength standard bars, and welcome splash styles. |
| `source/types.ts` | Strict domain types (`AppState`, `WorkoutLog`, `ExerciseData`, `PlanDay`, `BodyEntry`, `WorkoutSession`), structural `Chart.js` v4.4.1 and `SpeechRecognition` interfaces, and `Window` augmentation. |
| `source/main.ts` | Browser entrypoint calling `createAppRuntime()` and `bootstrapApp()`. |
| `source/data/muscles.ts` | Muscle group colors (`GROUPS`, `GROUP_NAMES`), parent categories (`PARENT`, `PARENT_ENTRIES`, `PAR`), legacy group map (`LEG`), metric labels (`METRICS`, `METRIC_KEYS`), and day names (`DN`). |
| `source/data/exercises.ts` | Built-in exercise library (`LIB`, `LIBL`). |
| `source/data/body-svg.ts` | Procedural SVG body silhouette paths and region mappings (`REGS`, `R2G`, `NEU`, `FR`, `BK`). |
| `source/data/standards.ts` | Strength Level tables (`STD`, `STDL`, `PC`, `LV`), `DOTS_COEFF`, and `PULLUP_THRESHOLDS`. |
| `source/data/quotes.ts` | Welcome splash quotes (`QT`). |
| `source/core/format.ts` | Date helpers (`iso`, `today`, `shift`, `nice`, `tIdx`, `dayDate`, `weekKey`, `mmss`), HTML escaping (`esc`), number formatting (`fmt`), and unit conversion (`U`, `K`, `LB`). |
| `source/core/storage.ts` | `KEY = 'platelog.v1'`, `createDefaultState()`, `normalizeExercises()`, `loadState()`, `saveState()`, and `parseBackupState()`. |
| `source/core/state.ts` | Runtime state container (`AppRuntime`, `createAppRuntime()`), `save()`, `gOf()`, `allLogs()`, and `wsOn()`. |
| `source/core/metrics.ts` | Log aggregation (`agg`), progression targets (`target`, `sug`), `streak`, Epley 1RM (`e1`), Strength Level & DOTS (`stdAt`, `pct`, `pctG`, `dotsScore`), `formatPlates()`, `parseQuickLog()`, and `matchQuickExercise()`. |
| `source/ui/dom.ts` | Typed DOM query/dataset helpers (`qs`, `qsa`, `byId`, `getData`). |
| `source/ui/theme.ts` | Theme switching (`isDark`, `applyTheme`), `toast()`, and `burst()` confetti. |
| `source/ui/charts.ts` | `initChartDefaults()`, `destroyCharts()`, and `mk()` chart wrapper guarding `window.Chart`. |
| `source/ui/muscle-map.ts` | SVG muscle thumbnails and interactive body map (`fig`, `wkSets`, `lastD`, `ds`, `rc`, `intro`, `flexM`, `mapFig`). |
| `source/ui/today-plan.ts` | Today stepper cockpit and weekly planner (`setT`, `swap`, `renderToday`, `renderPlan`, `addPlan`, `planSug`). |
| `source/ui/lifts.ts` | Searchable, muscle-filtered collapsible exercise cards and progress charts (`renderLifts`). |
| `source/ui/body-standards.ts` | Body metric chart/form (`renderBody`) and Strength Level / DOTS / Pull-up panels (`renderStd`, `stdExtra`). |
| `source/ui/more.ts` | Insights tiles, 12-week heatmap, settings, and backup/restore box (`renderMore`). |
| `source/ui/modals.ts` | Exercise autocomplete (`showSug`, `syncSheet`), barbell plate hint (`plates`), log-set sheet (`openSheet`, `logSet`, `addSetFromSheet`), rest countdown (`startRest`, `tickRest`), detail sheets (`editSet`, `openFinish`, `renderMuscle`, `openMuscle`, `openDay`), and welcome splash (`initWelcome`). |
| `source/ui/app.ts` | Top header (`renderTop`), active workout bar (`renderBar`), full redraw (`render`), tab switching (`go`), event delegation (`bindEvents`), and `bootstrapApp()`. |

## Compiler strictness and typed lint

Type checking and linting target `source/**/*.ts` with zero runtime npm dependencies and zero JavaScript files permitted under `source/`:

- **`tsconfig.json` (`typescript@7.0.2`):** `target: "ES2022"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `module: "ESNext"`, `moduleResolution: "Bundler"`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `noPropertyAccessFromIndexSignature: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `forceConsistentCasingInFileNames: true`, `allowImportingTsExtensions: true`, `noEmit: true`, `allowJs: false`, `skipLibCheck: false`, and `types: []`.
- **`.oxlintrc.json` (`oxlint@1.89.0` + `oxlint-tsgolint@7.0.2005`):** Enforces 9 typed TypeScript rules as `"error"` (`typescript/no-explicit-any`, `typescript/no-unsafe-assignment`, `typescript/no-unsafe-argument`, `typescript/no-unsafe-call`, `typescript/no-unsafe-member-access`, `typescript/no-unsafe-return`, `typescript/no-floating-promises`, `typescript/no-misused-promises`, `typescript/switch-exhaustiveness-check`) via `oxlint --type-aware --tsconfig tsconfig.json --config .oxlintrc.json --deny-warnings`.
- **`build/typecheck.mjs`:** Rejects any `.js`/`.jsx`/`.mjs`/`.cjs` files in `source/`, rejects `@ts-nocheck`/`@ts-ignore`/`@ts-expect-error` directives, verifies `tsc --version` matches `7.0.2`, and runs either `tsc` (default) or `oxlint --type-aware` (`--lint`).

## Build and verification pipeline (`build/`)

- **`build/build.mjs`:**
  1. Verifies `source/app.html` has exactly one `<!-- HD:CSS -->` and one `<!-- HD:JS -->` marker.
  2. Checks `source/styles.css` contains no `</style` tag and runs `esbuild.transform` (`loader: 'css'`, `charset: 'utf8'`, `minify: false`).
  3. Bundles `source/main.ts` with `esbuild` (`absWorkingDir: rootDir`, `bundle: true`, `platform: 'browser'`, `format: 'iife'`, `target: 'es2022'`, `charset: 'utf8'`, `legalComments: 'none'`, `minify: false`), rejects `</script`, preserves literal `KEY='platelog.v1'`, and validates syntax via `node:vm` `Script`.
  4. Injects `<style>...</style>` and `<script>...</script>` into `source/app.html` and verifies no unresolved `HD:*` markers, `<title>Health Director</title>`, `<h1>Health Director</h1>`, 1 inline `<script>`, unique static HTML IDs, all 13 required landmark IDs (`p-today`, `p-train`, `p-lifts`, `p-body`, `p-more`, `nav`, `fab`, `rest`, `veil`, `mveil`, `toast`, `wel`, `wbar`), and all 4 `data-t` nav tabs (`today`, `lifts`, `body`, `more`).
  5. Writes `index.html` by default, or checks byte-for-byte equality against existing `index.html` with `--verify` (`npm run legacy:build -- --verify`).
- **`build/verify.mjs`:** Runs `typecheck`, `lint:types`, `build:check`, `node tests/smoke.cjs`, and `node --test tests/core.test.mjs` in sequence (`npm run legacy:verify`).

## Layout and views

Navigation (`#nav`) switches between four tabs via `go()` (`source/ui/app.ts`):

| Tab | DOM container | Responsibility |
| --- | --- | --- |
| `today` | `#p-today`, `#p-train` | Active workout stepper, quick text/voice logger (`quick()`, `mic()`, `parseQuickLog()`, `matchQuickExercise()`), SVG muscle map (`mapFig()`), and inline weekly planner (`#plan`, `renderPlan()`). |
| `lifts` | `#p-lifts` | Searchable (`#lq`), muscle-filtered, collapsible exercise cards (`renderLifts()`, `openC`) with Chart.js graphs (`Weight`, `Volume`, `Est. 1RM`). |
| `body` | `#p-body` | Body weight & circumference form/chart (`#body`, `renderBody()`) and Strength Level / DOTS / Pull-up standards (`#std`, `renderStd()`, `stdExtra()`). |
| `more` | `#p-more` | Summary tiles, clickable 12-week heatmap (`openDay()`), name/theme/unit settings, and JSON copy/restore backup (`renderMore()`). |

Global overlays and floating chrome:

- `#wbar`: Fixed active-workout timer strip (`renderBar()`), shown when a workout session (`S.ws`) is active and the user is away from `today`.
- `#fab`: `+ Log a set` button (hidden on `today`, `body`, and `more`).
- `#rest`: Rest countdown timer (`startRest()`, `tickRest()`), with audio beep (`AudioContext`) and vibration when supported.
- `#veil` / `#form`: Full set-logging bottom sheet with exercise autocomplete (`showSug()`), muscle-group selector, RPE, warm-up toggle, note, date, and barbell plate calculator (`plates()`, `formatPlates()`).
- `#mveil` / `#ms`: Shared detail sheet for muscle volume breakdown (`openMuscle()`), editing/deleting sets (`editSet()`), workout finish summary (`openFinish()`), and heatmap day inspection (`openDay()`).
- `#toast`: Status and PR notification banner (`toast()`).
- `#wel`: First-launch name prompt and quote welcome splash (`initWelcome()`).

## Styling and motion

- Light and dark themes use CSS custom properties (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--chip`, `--acc`, `--onacc`, `--grid`) controlled via `data-theme` on `<html>` (`applyTheme()`) and `prefers-color-scheme: dark`.
- Muscle maps (`FR`, `BK`, `NEU`) are procedural SVG paths with CSS flex/pulse animations respecting `prefers-reduced-motion`.

## External dependencies

`source/app.html` (and generated `index.html`) references two external URLs in `<head>`:

1. `https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap`
2. `https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js`

TypeScript code types the CDN global `window.Chart` structurally in `source/types.ts` (`ChartConstructor`, `ChartConfiguration`, `ChartInstance`, `ChartTooltipContext`) with no `chart.js` or `@types/chart.js` package dependency. `initChartDefaults()` and `mk()` in `source/ui/charts.ts` guard `window.Chart` so core logging works offline without errors, while charts require network access (or cached/future locally vendored assets).
