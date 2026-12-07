# Instructions for AI agents

These rules apply to every AI coding agent working in this repository. The repository owner's explicit instruction in the current conversation is the only thing that overrides them.

**Health Director is being redesigned.** Start at [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md), then read [docs/STATUS.md](docs/STATUS.md) for where the building stands and which work package is next. The redesign documents in `docs/` are the authority for what is being built. Until package 1.8, today's code (the gym tracker) lives on in `legacy/`; its rules are at the end of this file.

## Branches and automatic sync

- Never commit or push to `main`. Do all work on `working` (or an explicitly assigned branch).
- The owner has pre-authorized AI sessions to **automatically commit and push** completed, verified work on `working` to `origin/working` (so local progress stays backed up in GitHub).
- Before committing and pushing on `working`:
  - Preserve any unrelated or unexplained user edits (check `git status` and `git diff` first; stage only the intended changes).
  - Run `npm run check` (every gate, the legacy app's own checks included) and confirm it passes. It needs Node 26.12.1 and npm 12.2.1 (`.node-version`; with `nvm`: `nvm install 26.12.1`, then, from outside the project, `npm install --global npm@12.2.1` if `npm -v` says otherwise), and, for the browser journeys, the pinned Playwright's Chromium (`npx playwright install --only-shell chromium`).
  - Ensure no secrets, credentials, `node_modules/`, `dist/`, `.tmp/`, generated QA output or personal backups are staged.
- GitHub Actions runs `npm run check` on every push to `working` (`.github/workflows/check.yml`; owner, 7 Dec 2026), with `npm audit` beside it. A red run is fixed before more work is pushed on top of it.
- Never force-push, rebase or amend commits on a shared branch unless the owner asks or you created that branch in the current task and nobody else uses it.
- Never delete `main`. Never delete branches or tags you did not create in the current task.
- Never merge, approve or close a pull request unless asked.

## Ask the owner first

Stop and ask before you:

- delete, overwrite or move tracked files beyond what the requested change needs (including moving today's app to `legacy/` in package 1.1 and removing it in 1.8);
- rewrite git history in any form;
- change repository settings, branch protection, workflows, hosting configuration or release identity;
- deploy anything (the owner deploys to Firebase by hand);
- add a runtime dependency, or anything loaded from a CDN;
- change a stored data format after it has been used with real data, or do anything that would delete someone's data;
- bundle data from a source whose licence is not cleared ([docs/NUTRITION.md](docs/NUTRITION.md) §2);
- act where two documents, or a document and the code, contradict each other, or where content you need does not exist.

## Reading other repositories

Sessions may read, never write, any of the owner's repositories that a document here refers to, on any branch (owner, 7 Dec 2026): Study Director, Practice Director, Practice Desk, Revision Director, Calendar and Ayana among them. For Ayana the branch is `funny-shannon-2`. Clone them outside this repository, and record what was read and taken in [docs/REFERENCES.md](docs/REFERENCES.md).

## Data and secrets

- Never commit secrets, tokens, credentials (Firebase's included), personal backups or exports, installed dependencies, `dist/` or generated QA output.
- Treat the family's own records (what they ate, did and measured) as theirs: never upload or share them. Plans written by family for the app are part of the repo by the owner's choice.

## Honesty

- Report only what you actually changed and checked. Say plainly when a check was skipped or failed; never claim an unrun check passed.
- Keep documentation aligned with the code. If code and a redesign document disagree, say which is wrong rather than quietly following the code. When behaviour changes on the owner's word, change the document in the same commit.

## How a session works

The full routine, the meaning of "done", the budgets and the tests are in [docs/BUILD.md](docs/BUILD.md) §3. In short:

1. Read `AGENTS.md`, `docs/STATUS.md`, and the documents your package names.
2. Say what you will build; ask only what is truly the owner's to decide.
3. Build, with tests beside the code.
4. Prove it: the checks pass, and screens are looked at in screenshots at 390, 820 and 1440 px in both themes.
5. Update `docs/STATUS.md`, commit, push to `working`.
6. Report: what works, what to try, what was left out, any question.

## The rules of the new code

These are set out in [docs/BUILD.md](docs/BUILD.md) §1; all of them hold from package 1.1 on.

1. `core` is pure: no screen, no storage, no clock (the date is passed in), no randomness.
2. A screen never writes to storage. It issues a command, which writes in one transaction, whole or not at all.
3. Every kind of record and fact is declared once, in `domain/`, with its codec and format number.
4. Dependencies point one way: `ui` → `app` → `core` → `domain` ← `data`. A test enforces it.
5. Nothing that can be worked out is stored.
6. Every number lives in `core/rules.ts`, with its reason and source; engineering limits and budgets live in `contracts/` the same way ([docs/BUILD.md](docs/BUILD.md) §2). Reference tables live in `content/`, with their source.
7. Every word on screen comes from the typed English/Hindi word list. Simple-presentation labels respect the word limit.
8. Presentations are data.
9. TypeScript stays strict (TypeScript 7, every current compiler flag), with type-aware linting: no `any`, and no `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`.

## Today's code, until package 1.8

These rules keep the current gym tracker working until the new app replaces it. It lives in `legacy/`, with its own `tsconfig.json` and `.oxlintrc.json`, and shares the root `node_modules/`.

- `legacy/source/` is today's authoritative code; `legacy/index.html` is generated from it by `legacy/build/build.mjs`. **Never hand-edit `legacy/index.html`.** Change `legacy/source/`, run `npm run legacy:build`, then `npm run legacy:verify`.
- Weights are stored in kilograms; `U()` and `K()` in `legacy/source/core/format.ts` convert for display and input.
- `KEY = 'platelog.v1'` stays declared as `export const KEY = 'platelog.v1'` in `legacy/source/core/storage.ts`, so the build keeps the literal `KEY='platelog.v1'`.
- No `.js`, `.jsx`, `.mjs` or `.cjs` files under `legacy/source/`.
- Keep the `<!-- HD:CSS -->` and `<!-- HD:JS -->` markers, the 13 required landmark IDs and the 4 `data-t` tabs in `legacy/source/app.html`. Never put `</style` in `legacy/source/styles.css` or `</script` in bundled JavaScript.
- Chart.js 4.4.1 is loaded from a CDN as `window.Chart`, typed structurally in `legacy/source/types.ts`. (The new app loads nothing from a CDN.)
- Commands: `npm run legacy:build`, `npm run legacy:verify` (types, typed lint, byte check of `legacy/index.html`, smoke tests, unit tests), `npm run legacy:test`. `npm run check` runs `legacy:verify` as its last step.
- Today's code is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DATA_AND_STORAGE.md](docs/DATA_AND_STORAGE.md).
