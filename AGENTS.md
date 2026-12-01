# Instructions for AI agents

These rules apply to every AI coding agent working in this repository. The repository owner's explicit instruction in the current conversation is the only thing that overrides them.

**A redesign is planned:** read [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) first. Until its phase 1 starts, the rules below describe the current code correctly; phase 0 rewrites this file.

## Branches and automatic sync

- Never commit or push to `main`. Do all work on `working` (or an explicitly assigned branch).
- The owner has pre-authorized AI sessions to **automatically commit and push** completed, verified work on `working` to `origin/working` (so local progress stays backed up in GitHub).
- Before committing and pushing on `working`:
  - Preserve any unrelated or unexplained user edits (check `git status` and `git diff` first; stage only the intended changes).
  - Run `npm run verify` (and `npm run build` when `source/` changed) and confirm it passes.
  - Ensure no secrets, credentials, `node_modules/`, or personal backups are staged.
- Never force-push, rebase or amend commits on a shared branch unless the owner asks or you created that branch in the current task and nobody else uses it.
- Never delete `main`. Never delete branches or tags you did not create in the current task.
- Never merge, approve or close a pull request unless asked.

## Ask the owner first

Stop and ask before you:

- delete, overwrite or move tracked files beyond what the requested change needs;
- rewrite git history in any form;
- change repository settings, branch protection, workflows, deployment configuration or release identity;
- change the `localStorage` key (`platelog.v1`) or break compatibility with existing saved state/backups;
- add runtime npm dependencies, external servers, or browser requirements that break the self-contained single-file generated `index.html` output.

## Data and secrets

- Never commit secrets, tokens, credentials, personal health/workout backups or exports, installed dependencies (`node_modules/`) or generated QA output.
- Treat the owner's workout, body and meal data as private. Never upload or share it.

## Honesty

- Report only what you actually changed and checked. Say plainly when a check was skipped or failed; never claim an unrun check passed.
- Keep current-state documentation (`README.md`, `docs/*.md`, `CHANGELOG.md`) aligned with actual code in `source/`, `build/`, and generated `index.html`.

## This repository: Health Director

- **`source/` is the authoritative codebase**, written in strict TypeScript 7 (`typescript@7.0.2`), CSS, and an HTML shell template. **`index.html` is a generated build output** compiled by `build/build.mjs`.
- **Never hand-edit `index.html`.** Make all HTML, CSS, and TypeScript changes under `source/`, regenerate `index.html` with `npm run build`, and verify with `npm run verify`.
- All weights in `S.ex[*].logs[*].w` and `S.body[*].bw` are stored internally in kilograms (`kg`); `U()` and `K()` (`source/core/format.ts`) handle `kg`/`lb` conversion for display and input.
- `KEY = 'platelog.v1'` is preserved in `localStorage` (`source/core/storage.ts`) so existing user data and JSON backups remain compatible. `KEY` must remain declared as `export const KEY = 'platelog.v1'` in that single module so `build/build.mjs` preserves literal `KEY='platelog.v1'` in generated `index.html`.
- Strict TypeScript 7 & lint rules (`tsconfig.json`, `.oxlintrc.json`, `build/typecheck.mjs`):
  - No `.js`, `.jsx`, `.mjs`, or `.cjs` files under `source/` (`allowJs: false` and enforced by `build/typecheck.mjs`).
  - Zero `any` and zero `@ts-ignore`, `@ts-expect-error`, or `@ts-nocheck` comments.
  - Satisfy `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `skipLibCheck: false`, and explicit `.ts` extensions on relative imports (`allowImportingTsExtensions`).
  - Pass `oxlint --type-aware` rules in `.oxlintrc.json` (`no-explicit-any`, `no-unsafe-*`, `no-floating-promises`, `no-misused-promises`, `switch-exhaustiveness-check`).
  - Preserve `<!-- HD:CSS -->` and `<!-- HD:JS -->` markers, the 13 required landmark IDs, and 4 `data-t` tabs in `source/app.html`; do not include `</style` in `source/styles.css` or `</script` in bundled JS.
- `tests/` contains development-only checks (`tests/smoke.cjs` and `tests/core.test.mjs`). Generated `index.html` must not depend on `tests/` or `docs/`, nor bundle runtime npm dependencies (`Chart.js` `4.4.1` is loaded via CDN global `window.Chart` using strict structural interfaces in `source/types.ts`).

### Navigation map (`source/` and `build/`)

| Path | Purpose |
| --- | --- |
| `source/app.html` | HTML shell (`<!-- HD:CSS -->`, `<!-- HD:JS -->`), `#bv` SVG filter, landmarks (`#p-today`, `#p-train`, `#p-lifts`, `#p-body`, `#p-more`, `#wbar`, `#nav`, `#fab`, `#rest`, `#veil`, `#mveil`, `#toast`, `#wel`) |
| `source/styles.css` | Theme variables (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--chip`, `--acc`, `--onacc`, `--grid`), layout, SVG muscle map animations, strength standard bars, welcome splash |
| `source/types.ts` | Strict domain, `AppState`, `ChartConfiguration`/`ChartInstance`/`ChartConstructor`, `SpeechRecognition*`, and `Window` augmentation |
| `source/main.ts` | Entrypoint calling `createAppRuntime()` and `bootstrapApp()` |
| `source/data/` | `muscles.ts` (`GROUPS`, `PARENT`, `PAR`, `LEG`, `METRICS`, `DN`), `exercises.ts` (`LIB`, `LIBL`), `body-svg.ts` (`REGS`, `R2G`, `NEU`, `FR`, `BK`), `standards.ts` (`STD`, `STDL`, `PC`, `LV`, `DOTS_COEFF`, `PULLUP_THRESHOLDS`), `quotes.ts` (`QT`) |
| `source/core/` | `format.ts` (`U`, `K`, `iso`, `today`, `shift`, `esc`, `nice`, `fmt`, `tIdx`, `dayDate`, `weekKey`, `mmss`), `storage.ts` (`KEY`, `loadState`, `saveState`, `parseBackupState`, `normalizeExercises`), `state.ts` (`createAppRuntime`, `save`, `gOf`, `allLogs`, `wsOn`), `metrics.ts` (`agg`, `target`, `sug`, `streak`, `e1`, `stdAt`, `pct`, `pctG`, `dotsScore`, `formatPlates`, `parseQuickLog`, `matchQuickExercise`) |
| `source/ui/` | `dom.ts`, `theme.ts`, `charts.ts`, `muscle-map.ts`, `today-plan.ts`, `lifts.ts`, `body-standards.ts`, `more.ts`, `modals.ts`, `app.ts` |
| `build/` | `build.mjs` (esbuild CSS/TS IIFE bundle -> `index.html`, `--verify`), `typecheck.mjs` (`tsc` 7.0.2 & `oxlint --type-aware` via `--lint`), `verify.mjs` (full verification orchestrator) |

## Validation

Run these commands from the repository root (`Health Director/`) after editing `source/` or `build/`:

```sh
npm run check:types
npm run build
npm run verify
npm test
```

- `npm run check:types` runs `tsc` 7.0.2 (`npm run typecheck`) and `oxlint --type-aware` (`npm run lint:types`).
- `npm run build` regenerates `index.html` from `source/`.
- `npm run verify` runs `typecheck`, `lint:types`, `build:check` (`build.mjs --verify` byte-equality against `index.html`), `tests/smoke.cjs`, and `node --test tests/core.test.mjs`.
- `npm test` runs `node tests/smoke.cjs && node --test tests/core.test.mjs`.

For UI, Chart.js, or storage changes, also open generated `index.html` in a real browser across light/dark themes and mobile/desktop widths, and verify backup/restore and `localStorage` persistence.
