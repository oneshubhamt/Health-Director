# Plan checks

Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. Plan checks

**Robust but not burdensome:** a registry of small, sourced rules, each tested.

### A check

- A pure function over a plan (or recent intake), the profile and the library.
- It returns findings, each with:
  - a severity: note or caution;
  - what it is about;
  - a plain message;
  - the numbers behind it;
  - its source;
  - where possible, a suggestion.
- **Each check has:** an id, a version, a source, and two test fixtures (a plan that should trigger it, one that should not).
- **Its thresholds** live in `core/rules.ts`, each with its reason and source.
- **Shown** in Everything and Care, **never in Simple.** Checks warn; they never block.

### The first families

| Family | Checks |
|---|---|
| Adequacy | Planned or recent intake below the average requirement, or below the RDA, per nutrient, over the plan's rotation or the last 7 and 28 days |
| Upper limits | Above the tolerable upper limit (for example sodium, or vitamin A, D, iron or zinc from supplements) |
| Energy and protein | Energy against the requirement range; protein per kg of body weight |
| Vegetarian essentials | A regular B12 source; calcium; iron alongside vitamin C; an omega-3 source |
| Data quality | A planned food missing values for a tracked nutrient; missing Hindi names; missing home measures |
| Exercise safety | An exercise whose precaution tags conflict with the person's conditions; a dose out of range; progression faster than the plan's own limit |
| Activity guidelines | Weekly moderate activity, muscle strengthening, and balance work for older adults, against the WHO 2020 guidelines |
| Plan structure | A slot with no choices; a repeat rule that never falls in the plan's dates |

**Claude's part:** every hardwired plan is reviewed against its sources in the pull request that adds it, with the sources cited.


## 2. The first registry

Each row is one check. Its thresholds sit in `core/rules.ts` with the source named here. "Window" is what it looks at: a plan (over its rotation of days) or recent intake (the last 7 and 28 days).

| Id | Family | Looks at | Finds | Source of thresholds | Severity |
|---|---|---|---|---|---|
| `nutrient.below-ear` | Adequacy | Plan or recent intake, per nutrient with an EAR | Average below the EAR: intake likely inadequate | The active reference set | Caution |
| `nutrient.below-rda` | Adequacy | Same | Average between the EAR and the RDA | The active reference set | Note |
| `nutrient.below-ai` | Adequacy | Nutrients with only an AI | Average below the AI (adequacy cannot be judged; said so) | The active reference set | Note |
| `nutrient.above-ul` | Upper limits | Plan or recent intake, including supplements | Average above the tolerable upper limit | The active reference set | Caution |
| `energy.range` | Energy and protein | Plan or recent intake | Energy well outside the requirement for the profile's weight and activity | The active reference set's method | Note |
| `protein.per-kg` | Energy and protein | Same | Protein per kg of body weight below the reference | The active reference set | Note |
| `veg.b12-source` | Vegetarian essentials | Plan | No regular B12 source (dairy, fortified food or supplement) in the rotation | The active reference set, for the amount | Caution |
| `veg.calcium` | Vegetarian essentials | Plan | Calcium mostly below the EAR across the rotation | The active reference set | Note |
| `veg.iron-vitc` | Vegetarian essentials | Plan, per meal | Iron-rich meals with no vitamin C source; tea or coffee in the same slot | Absorption guidance, cited in `rules.ts` | Note |
| `veg.omega3` | Vegetarian essentials | Plan | No ALA source (for example flaxseed, walnut, mustard oil) | The active reference set | Note |
| `data.missing-nutrient` | Data quality | Plan | A planned food lacks values for a tracked nutrient, so totals undercount | — | Note |
| `data.missing-hindi` | Data quality | Plan for a Hindi profile | A planned food or exercise has no Hindi name | — | Caution |
| `data.missing-measure` | Data quality | Plan | A planned food has no home measure in the amount's unit | — | Note |
| `ex.precaution` | Exercise safety | Exercise plan, profile conditions | An exercise's precaution tags conflict with the person's conditions | The prescriber's tags | Caution |
| `ex.dose-range` | Exercise safety | Exercise plan | A dose outside the exercise's sensible range | The library entry's range | Note |
| `ex.progression` | Exercise safety | Exercise plan over time | Progression faster than the plan's own stated limit | The prescriber's limit | Note |
| `act.moderate` | Activity guidelines | Recent facts | Weekly moderate-equivalent minutes below 150 | WHO 2020 guidelines on physical activity | Note |
| `act.strength` | Activity guidelines | Recent facts | Muscle-strengthening on fewer than 2 days a week | WHO 2020 | Note |
| `act.balance-older` | Activity guidelines | Recent facts, adults 65 and over | Multicomponent balance and strength work on fewer than 3 days a week | WHO 2020 | Note |
| `plan.empty-slot` | Plan structure | Plan | A slot with no choices | — | Note |
| `plan.repeat-never` | Plan structure | Plan | A repeat rule that never falls within the plan's dates | — | Caution |

**Adding a check** means a function, a row here, its thresholds in `rules.ts` with a source, and its two fixtures.
