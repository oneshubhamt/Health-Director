# Architecture

Health Director is currently implemented as a single self-contained HTML file ([`index.html`](../index.html)) using vanilla CSS and JavaScript.

## Layout and views

Navigation (`#nav`) switches between four tabs via `go(tab)`:

| Tab | DOM container | Responsibility |
| --- | --- | --- |
| `today` | `#p-today`, `#p-train` | Active workout stepper, quick text/voice logger (`quick()`, `mic()`), SVG muscle map (`mapFig()`), and inline weekly planner (`#plan`, `renderPlan()`). |
| `lifts` | `#p-lifts` | Searchable (`#lq`), muscle-filtered, collapsible exercise cards (`renderLifts()`, `card()`) with Chart.js graphs (`Weight`, `Volume`, `Est. 1RM`). |
| `body` | `#p-body` | Body weight & circumference form/chart (`#body`, `renderBody()`) and Strength Level / DOTS standards (`#std`, `renderStd()`, `stdExtra()`). |
| `more` | `#p-more` | Summary tiles, clickable 12-week heatmap (`openDay()`), name/theme/unit settings, and JSON copy/restore backup (`renderMore()`). |

Global overlays and floating chrome:

- `#wbar`: Fixed active-workout timer strip (`renderBar()`), shown when a workout session (`S.ws`) is active and the user is away from `today`.
- `#fab`: `+ Log a set` button (hidden on `today`, `body`, and `more`).
- `#rest`: Rest countdown timer (`startRest()`, `tick()`), with audio beep and vibration when supported.
- `#veil` / `#form`: Full set-logging bottom sheet with exercise autocomplete (`showSug()`), muscle-group selector, RPE, warm-up toggle, note, date, and barbell plate calculator (`plates()`).
- `#mveil` / `#ms`: Shared detail sheet for muscle volume breakdown (`openMuscle()`), editing/deleting sets (`editSet()`), workout finish summary (`openFinish()`), and heatmap day inspection (`openDay()`).
- `#wel`: First-launch name prompt and quote welcome splash.

## Styling and motion

- Light and dark themes use CSS custom properties (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--acc`, `--onacc`, `--chip`, `--grid`) controlled via `data-theme` on `<html>` (`applyTheme()`).
- Muscle maps (`FR`, `BK`, `NEU`) are procedural SVG paths with CSS flex/pulse animations respecting `prefers-reduced-motion`.

## External dependencies

Right now `index.html` references two external URLs in `<head>`:

1. `https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap`
2. `https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js`

Core logging falls back gracefully without the font, while `Chart.js` is required for charts (`mk()`). If full offline travel support is added later, `Chart.js` can be vendored locally.
