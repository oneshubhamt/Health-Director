# Instructions for AI agents

These rules apply to every AI coding agent working in this repository. The repository owner's explicit instruction in the current conversation is the only thing that overrides them.

## Branches and automatic sync

- Never commit or push to `main`. Do all work on `working` (or an explicitly assigned branch).
- The owner has pre-authorized AI sessions to **automatically commit and push** completed, verified work on `working` to `origin/working` (so local progress stays backed up in GitHub).
- Before committing and pushing on `working`:
  - Preserve any unrelated or unexplained user edits (check `git status` and `git diff` first; stage only the intended changes).
  - Run `node tests/smoke.cjs` (and any relevant checks) and confirm it passes.
  - Ensure no secrets, credentials, or personal backups are staged.
- Never force-push, rebase or amend commits on a shared branch unless the owner asks or you created that branch in the current task and nobody else uses it.
- Never delete `main`. Never delete branches or tags you did not create in the current task.
- Never merge, approve or close a pull request unless asked.

## Ask the owner first

Stop and ask before you:

- delete, overwrite or move tracked files beyond what the requested change needs;
- rewrite git history in any form;
- change repository settings, branch protection, workflows, deployment configuration or release identity;
- change the `localStorage` key (`platelog.v1`) or break compatibility with existing saved state/backups;
- introduce build tooling, external runtime dependencies or servers when extending the single-file app.

## Data and secrets

- Never commit secrets, tokens, credentials, personal health/workout backups or exports, installed dependencies or generated QA output.
- Treat the owner's workout, body and meal data as private. Never upload or share it.

## Honesty

- Report only what you actually changed and checked. Say plainly when a check was skipped or failed; never claim an unrun check passed.
- Keep current-state documentation (`README.md`, `docs/*.md`, `CHANGELOG.md`) aligned with actual code in `index.html`.

## This repository: Health Director

- Health Director is currently a single-file local-first application in `index.html` (renamed from Plate Log).
- All weights in `S.ex[*].logs[*].w` and `S.body[*].bw` are stored internally in kilograms (`kg`); `U()` and `K()` handle `kg`/`lb` conversion for display and input.
- `KEY = 'platelog.v1'` is preserved in `localStorage` so existing user data and JSON backups remain compatible.
- `tests/` contains development-only checks (`node tests/smoke.cjs`). `index.html` must not depend on `tests/` or `docs/`.

### Navigation map (`index.html`)

| Anchor / ID | Purpose |
| --- | --- |
| `<style>` (lines 27-208) | Theme variables, layout, SVG muscle map animations, strength standard bars, welcome splash |
| `#p-today`, `#p-train` | Today logging cockpit, SVG muscle map, and `#plan` weekly planner |
| `#p-lifts` | Searchable muscle-grouped collapsible exercise cards and Chart.js progress charts |
| `#p-body` | Body weight/measurements (`#body`) and Strength Level / DOTS standards (`#std`) |
| `#p-more` | Insights tiles, 12-week heatmap, settings (name, theme, units), JSON backup/restore |
| `#wbar`, `#rest`, `#veil`, `#mveil`, `#toast`, `#wel` | Active workout timer bar, rest countdown, log-set sheet, modal sheet, toast, welcome splash |

## Validation

Run the dependency-free smoke check from the repository root after editing `index.html`:

```sh
node tests/smoke.cjs
```

For UI, Chart.js or storage changes, also open `index.html` in a real browser across light/dark themes and mobile/desktop widths, and verify backup/restore and localStorage persistence.
