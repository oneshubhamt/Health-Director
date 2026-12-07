# Health Director: start here

**The redesign of Health Director, planned on 1–7 Dec 2026. The app people see is named SwasthOS** (स्वस्थ, "healthy"), at `swasthos.web.app`; "Health Director" remains the project's working name. It is being built in phases; [STATUS.md](STATUS.md) says where the building stands. Until package 1.8, today's code is the gym tracker described in [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

**What it is:** a calm daily companion for food and movement, for each person in the family, organised around the slots of their day. Each person gets a presentation of their own:

| Presentation | For |
|---|---|
| **Gym** | The owner's friend: today's layout, in the new look |
| **Everything** | The owner |
| **Simple · सरल** | The owner's mother: Hindi, very large, one tap per thing |
| **Care** | Phase 5: the owner and the owner's sister, a physiotherapist, writing plans for others |

## Reading order

| Document | Read it for |
|---|---|
| [PLAN.md](PLAN.md) | What the app does, for whom, how it feels, and what is deliberately later |
| [DECISIONS.md](DECISIONS.md) | Every decision with its date, what was reversed, what was taken from each reference repository and what was left, and how the plan was made |
| [DATA.md](DATA.md) | The kinds of data, the record envelope, IndexedDB and `localStorage`, the write path |
| [NUTRITION.md](NUTRITION.md) | The nutrient model, the registry, sources and licences, targets, and the permission letter to NIN |
| [CHECKS.md](CHECKS.md) | The plan checks, each with its source |
| [BUILD.md](BUILD.md) | The shape of the code, its rules, build, hosting, release, how sessions run, budgets and tests |
| [STATUS.md](STATUS.md) | Where the building stands, the work packages, and what waits on the owner |
| [REFERENCES.md](REFERENCES.md) | What each of the owner's other repositories is, what was read, and what this app takes or leaves |

## In a new session

1. Read [AGENTS.md](../AGENTS.md), then [STATUS.md](STATUS.md), then the documents your package names.
2. The reference repositories are for learning only ([REFERENCES.md](REFERENCES.md) records what was read and taken). Clone them read-only, outside this project, if a package needs them:
   ```bash
   GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/Practice-Director
   ```
   ```bash
   GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/study-director
   ```
   ```bash
   GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/calendar
   ```
   Ayana (`oneshubhamt/my-ayana`, branch `funny-shannon-2`) is private and needs the owner's access.

## History of this file

Until 7 Dec 2026 this file held the whole plan; phase 0 split it into the documents above. Earlier versions are in git: commits `2dbc9d2`, `d4d1d70`, `1e15ebe` and `14ef0a4`.
