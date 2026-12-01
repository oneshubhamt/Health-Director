# Health Director documentation

Documentation is organized by enduring system concern rather than session history.

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Authoritative `source/` TypeScript 7 modules, strict compiler/lint rules, build pipeline, views, and external dependencies. |
| [Data and storage](DATA_AND_STORAGE.md) | `localStorage` state schema, unit normalization, legacy group normalization, strength standards data, and backup/restore. |
| [Master plan](MASTER_PLAN.md) | **The redesign plan (1 Dec 2026, not yet built):** many people with their own presentations, a Hindi-first simple app, day slots and rhythms, a hero that recommends the next step, the one-line reader, food and nutrients, exercise library and SVG art, Calendar, IndexedDB, Firebase, phases, and a separate Hindu calendar and fasting-days programme; with lessons from Practice Director, Study Director, Calendar and Ayana. Supersedes the roadmap in PLAN.md. |
| [Product plan & roadmap](PLAN.md) | Completed TypeScript 7 baseline and planned expansion to meal planning and multi-modality activity tracking (gym, yoga, cardio, outdoors). Its roadmap is superseded by the master plan. |

Repository-level operational documents live at the root: [`README.md`](../README.md), [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md), and [`CHANGELOG.md`](../CHANGELOG.md).

## Documentation rule

Keep these files as **current-state specifications** (with [`PLAN.md`](PLAN.md) clearly marking unbuilt roadmap scope). When behaviour in `source/` or the build pipeline in `build/` changes, regenerate `index.html` and update the matching document, `CHANGELOG.md`, and `tests/` (`tests/smoke.cjs`, `tests/core.test.mjs`).
