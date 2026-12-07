# Health Director documentation

## The redesign (planned; being built in phases)

Start at [MASTER_PLAN.md](MASTER_PLAN.md).

| Document | Purpose |
| --- | --- |
| [PLAN.md](PLAN.md) | What the app does, for whom, and how it feels |
| [DECISIONS.md](DECISIONS.md) | Decision log with reversals, what was taken from each reference repository, history, references |
| [DATA.md](DATA.md) | Kinds of data, the record envelope, storage, the write path |
| [NUTRITION.md](NUTRITION.md) | Nutrient model and registry, sources and licences, targets |
| [CHECKS.md](CHECKS.md) | The plan-check registry |
| [BUILD.md](BUILD.md) | Code shape and rules, build, hosting, release, sessions, budgets, tests |
| [STATUS.md](STATUS.md) | Where the building stands, work packages, what waits on the owner |
| [REFERENCES.md](REFERENCES.md) | What was learned from each of the owner's other repositories |

## Today's code (until package 1.8 retires these pages)

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Today's `legacy/source/` TypeScript 7 modules, compiler and lint rules, the single-file build, views, external dependencies |
| [Data and storage](DATA_AND_STORAGE.md) | Today's `localStorage` state, units, group normalisation, strength standards, backup and restore |

Repository-level documents live at the root: [`README.md`](../README.md), [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md) and [`CHANGELOG.md`](../CHANGELOG.md).

## Documentation rule

The redesign documents are the authority for what is being built. If code and a document disagree, say which is wrong; when behaviour changes on the owner's word, change the document in the same commit. Today's-code pages stay accurate to `legacy/` (its `source/`, `build/` and `index.html`) until they are retired.
