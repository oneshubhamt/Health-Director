# Health Director documentation

Documentation is organized by enduring system concern rather than session history.

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Authoritative `source/` TypeScript 7 modules, strict compiler/lint rules, build pipeline, views, and external dependencies. |
| [Data and storage](DATA_AND_STORAGE.md) | `localStorage` state schema, unit normalization, legacy group normalization, strength standards data, and backup/restore. |
| [Product plan & roadmap](PLAN.md) | Completed TypeScript 7 baseline and planned expansion to meal planning and multi-modality activity tracking (gym, yoga, cardio, outdoors). |

Repository-level operational documents live at the root: [`README.md`](../README.md), [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md), and [`CHANGELOG.md`](../CHANGELOG.md).

## Documentation rule

Keep these files as **current-state specifications** (with [`PLAN.md`](PLAN.md) clearly marking unbuilt roadmap scope). When behaviour in `source/` or the build pipeline in `build/` changes, regenerate `index.html` and update the matching document, `CHANGELOG.md`, and `tests/` (`tests/smoke.cjs`, `tests/core.test.mjs`).
