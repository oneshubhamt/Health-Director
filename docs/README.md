# Health Director documentation

Documentation is organized by enduring system concern rather than session history.

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Single-file structure, views, interactive flows, and external dependencies. |
| [Data and storage](DATA_AND_STORAGE.md) | `localStorage` state schema, unit normalization, strength standards data, and backup/restore. |
| [Product plan & roadmap](PLAN.md) | Planned expansion to meal planning and multi-modality activity tracking (gym, yoga, cardio, outdoors). |

Repository-level operational documents live at the root: `README.md`, `AGENTS.md`, `CLAUDE.md`, and `CHANGELOG.md`.

## Documentation rule

Keep these files as **current-state specifications** (with `PLAN.md` clearly marking unbuilt roadmap scope). When behaviour in `index.html` changes, update the matching document, `CHANGELOG.md`, and `tests/smoke.cjs`.
