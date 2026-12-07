# Nutrition: the model, the sources and the targets

Robust from the beginning (owner, 7 Dec 2026). Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. Food and nutrients

**Robust from the beginning** (owner, 7 Dec). This is the starting design; the owner will discuss it in more depth.

### The nutrient registry (library)

- Every nutrient the app knows is declared once in `content/nutrients`, with:
  - its id;
  - its names in English and Hindi;
  - its group: energy, macronutrients, fibre, fats and fatty acids, sugars, minerals, vitamins, others;
  - its unit;
  - its integer base unit;
  - its display order;
  - its codes in each source (IFCT 2017, USDA FoodData Central).
- **Every nutrient the sources provide is carried,** not a chosen few. Adding one later is one line in the registry.
- **Units are exact.** Each nutrient has an integer base unit chosen to keep the source's precision (for example µg for vitamins and minerals, mg for macronutrients, tenths of a kcal for energy). Totals never drift.

### Food composition (library)

- A food has:
  - names in English and Hindi, plus other spellings ("dal", "daal", "दाल");
  - a category and tags (vegetarian, dairy, and so on);
  - its edible portion;
  - nutrient values per 100 g edible portion.
- **Each value carries its source and code,** and whether it was measured, calculated or borrowed from a similar food.
- **A missing value is unknown, never zero.**
- **Home measures:** कटोरी (bowl), roti, गिलास (glass), चम्मच (spoon), piece. Each converts to grams per food, with its source.
- **Sources.** Licences are in §2: IFCT 2017 and ICMR-NIN 2020 wait on NIN's written permission; until then foods come from USDA and targets from EFSA or the doctor.

  | Use | Source |
  |---|---|
  | Indian foods | IFCT 2017 (NIN) |
  | Gaps | USDA FoodData Central (public domain) |
  | Targets | ICMR-NIN 2020 |

### Dishes and cooking

- A dish (a recipe) lists its ingredients as foods in raw grams.
- It also has its cooked weight, so a portion of the cooked dish is a known share of the whole (the yield).
- Optionally, it has factors for nutrients lost in cooking (retention).
- Where yield or retention is not known, the totals say "not adjusted for cooking".
- Dish totals are worked out, never stored.

### Supplements and fortified foods

Library items too, with amounts per unit (a tablet, a sachet), so the doctor can plan them into a slot.

### Targets (from ICMR-NIN 2020)

- **Reference values:**
  - the average requirement (**EAR**), used to judge adequacy;
  - the recommended allowance (**RDA**), used as the goal;
  - an adequate intake where no RDA exists;
  - the **tolerable upper limit** where one is given.
- **From the profile, all optional:** age, sex, weight, height, activity level, and conditions (for checks).
- **Energy and protein** follow the tables' rules for body weight and activity.
- **The doctor can override any target,** with a reason, recorded as who and when.
- With missing details, the app uses the general adult reference and says so, or shows nothing.

### Intake

- A day's intake is the sum over what was recorded (amount × composition).
- **Coverage per nutrient** is shown beside the total ("calcium about 640 mg · 3 of 4 meals have calcium data").
- **Averages over 7 and 28 days** are shown, because a single day says little about habitual intake.
- **Status bands, as ranges:**
  - below the average requirement;
  - between the average requirement and the RDA;
  - at or above the RDA;
  - above the upper limit.

  Never red; the facts plainly.

### Who sees numbers

| Presentation | Numbers |
|---|---|
| Simple | None by default |
| Everything | The full picture |
| Care | The full picture, for the people planned for |

### Food search

- One field searches the food library and the person's own foods:
  - **by spelling**, forgiving typing slips;
  - **by sound**, with a key that follows Indian spelling, so "daal" finds "dal" and "chaval" finds "chawal";
  - **in Hindi or English.**
- A leading number with a measure is understood ("2 roti", "1 katori dal").
- This is a search, not the dropped reader.

### Growth

The library starts with the foods in the family's plans, then grows with use. Library ids never change once shipped. A removed item stays resolvable, so old records still read. A corrected composition value changes past totals too; that is intended, since totals are worked out.


## 2. Sources and licences (checked 7 Dec 2026)

| Source | Use | Terms found | Bundled? |
|---|---|---|---|
| **USDA FoodData Central** | Food composition, including raw ingredients for Indian dishes | Public domain, published under CC0 1.0. No permission needed; USDA asks that FoodData Central be cited as the source ([FDC](https://fdc.nal.usda.gov/), [FAQ](https://fdc.nal.usda.gov/faq)) | **Yes**, with the citation shown in the app's About |
| **IFCT 2017** (Indian Food Composition Tables, NIN) | Indian foods | © 2017 National Institute of Nutrition (ICMR). The book's notice bars storing or reproducing it electronically to create a product without written permission from NIN, Hyderabad ([IFCT 2017](https://nin.res.in/ebooks/IFCT2017.pdf)). No open data licence was found. | **Not until NIN gives written permission** |
| **ICMR-NIN 2020** (Nutrient Requirements for Indians: RDA, EAR, TUL) | Targets | © ICMR-NIN; the report says it may not be reproduced without prior written permission ([NIN](https://nin.res.in/RDA_Full_Report_2024.html), [brief note](https://www.nin.res.in/rdabook/brief_note.pdf)). The page titled "RDA Full Report 2024" holds the 2020 report; no newer edition was found. | **Not until NIN gives written permission** |
| **EFSA** dietary reference values and tolerable upper intake levels | Fallback targets | "Reproduction is authorised provided the source is acknowledged" ([EFSA legal notice](https://www.efsa.europa.eu/tr/legalnotice), [DRV summary](https://www.efsa.europa.eu:443/sites/default/files/2017_09_DRVs_summary_report.pdf)); each document's own notice is checked before use | Yes, if chosen, with the source acknowledged |

**What follows (decision waiting for the owner, [STATUS](STATUS.md)):**

1. **Ask NIN for written permission** to use IFCT 2017 values and ICMR-NIN 2020 reference values in a free, non-commercial, open-source family app, with full citation. One letter covers both, since both are NIN Hyderabad. A draft is in §6.
2. **Until then, the model is source-agnostic** and works with what may be used:
   - foods from USDA FoodData Central;
   - Indian dishes built as recipes from USDA ingredients (lentils, whole-wheat flour, rice, ghee, vegetables, milk and so on);
   - foods USDA lacks (some millets, sattu, makhana and the like) entered by family from packet labels, or left unknown;
   - targets from EFSA (labelled "European reference values") or set by the doctor.

   When permission arrives, IFCT and ICMR-NIN are added as further sources with no change to the model.

**Personal use (owner's question, 7 Dec).** India's Copyright Act 1957, section 52(1)(a)(i), allows fair dealing for private or personal use, including research. So looking up IFCT or ICMR-NIN values and using them for yourself and your family is a different matter from publishing them. The obstacle is only that **this repo is public and the app is served at a public address:** values bundled there are reproduced for anyone.

**The personal-use route (recommended while the letter is deferred):** a **private data pack**.
- A file of the IFCT values for the foods the family eats, and the ICMR-NIN reference values for the family's age and sex groups.
- It is kept privately (for example, in a private repository or on the owner's own device), never in this repo.
- It is imported on each family device ("Bring in a data pack"), checked against the registry before use, and stored only in that device's IndexedDB ([DATA §3](DATA.md)).
- The app treats it as one more source, with its citation.
- The feature belongs to phase 3.

Whether sharing a pack within the family counts as personal use is likely but not certain.

This is not legal advice. Facts as such may not be protected everywhere, but a compiled table can be, so permission is the safe route for anything published.

## 3. The nutrient registry

Every nutrient is declared once, in `content/nutrients`.

| Field | Holds |
|---|---|
| `id` | A stable id, never changed once shipped |
| `name` | `{ en, hi? }`. Hindi names are checked by a fluent reader before they are shown. |
| `group` | energy, proximates, macronutrients, fibre, sugars and starch, fats and fatty acids, minerals, vitamins, others |
| `unit` | The unit shown (kcal, g, mg, µg) |
| `base` | The integer unit stored (below) |
| `order` | Display order within its group |
| `codes` | This nutrient's code in each source (`fdc`, `ifct`), filled from each source's own nutrient table at import, never guessed |
| `derived` | For a derived nutrient: how it is worked out, and the rule's source in `core/rules.ts` |
| `refs` | Which reference values exist for it in each target source (EAR, RDA, AI, UL) |

**Stored amounts** are whole numbers of a base unit per 100 g edible portion, chosen so that no source's precision is lost:

| Shown in | Stored as | Example |
|---|---|---|
| kcal | J (joules) | 350 kcal → 1,464,400 |
| g | mg | 12.4 g protein → 12,400 |
| mg | µg | 0.08 mg thiamin → 80 |
| µg | ng | 0.6 µg vitamin B12 → 600 |

The values stay well inside JavaScript's safe integer range; table salt's sodium is about 38,758,000 µg per 100 g.

**The first registry.** Every nutrient a source provides is carried; adding one is one line.

| Group | Nutrients (id) | Shown in |
|---|---|---|
| Energy | `energy` (ऊर्जा) | kcal, with kJ beside it |
| Proximates | `water` (पानी) | g |
| Macronutrients | `protein` (प्रोटीन), `fat` (वसा), `carb` (available carbohydrate, कार्बोहाइड्रेट) | g |
| Fibre | `fibre` (total, रेशा), `fibre_sol`, `fibre_insol` | g |
| Sugars and starch | `sugars` (शक्कर), `starch` | g |
| Fats and fatty acids | `sfa`, `mufa`, `pufa`, `ala` (omega-3), `la` (omega-6), `trans` (g); `epa_dha`, `cholesterol` (mg) | g, mg |
| Minerals | `calcium` (कैल्शियम), `phosphorus`, `magnesium`, `sodium` (सोडियम), `potassium`, `iron` (आयरन), `zinc`, `copper`, `manganese` (mg); `selenium`, `iodine` (आयोडीन), `chromium`, `molybdenum` (µg) | mg, µg |
| Vitamins | `thiamin` (B1), `riboflavin` (B2), `niacin` (B3), `pantothenic` (B5), `vit_b6`, `vit_c`, `vit_e` (mg); `vit_a`, `retinol`, `beta_carotene`, `vit_d`, `vit_k`, `biotin`, `folate`, `folate_dfe`, `vit_b12` (µg) | mg, µg |
| Others | `choline`, `caffeine`; `phytate`, `oxalate` (these two affect absorption and are used by checks) | mg |

**Derived nutrients:**

| Nutrient | How it is worked out |
|---|---|
| `vit_a` (retinol activity) | From `retinol` and `beta_carotene`, using the active target source's conversion factor, kept in `core/rules.ts` with its citation |
| `folate_dfe` | Food folate plus 1.7 × folic acid where folic acid is known (fortified foods, supplements); otherwise equal to food folate |
| `energy` | The source's own value, with its method recorded. Recomputing from macronutrients is only a fallback, and is labelled as such. |

## 4. Reading the sources (the importers)

Each source has a small importer under `tools/` (development only). It reads the source's own files, maps its nutrient codes through the registry, converts to base units and writes `content/foods/<source>.json`. Known differences are handled once, there:

| Difference | Handling |
|---|---|
| USDA "Carbohydrate, by difference" includes fibre | `carb` = carbohydrate by difference − total dietary fibre, when both are present; otherwise `carb` is unknown |
| Energy in kJ (IFCT) or kcal (USDA) | Converted at 4.184 kJ per kcal, to J |
| A value reported as trace or not detected | Kept as a flag, not as zero |
| A food with no edible-portion figure | Edible portion 100%, flagged |

Each value keeps `{ src, code, how: 'measured' | 'calculated' | 'borrowed' }`.

## 5. Targets, in detail

- **Reference sets are data:** `content/references/<source>.json` holds groups (age band, sex, physiological state, activity level) and, per nutrient, whichever of EAR, RDA, AI and UL the source gives, with page or table citations.
- **Each profile has an active reference set** (a setting): EFSA or doctor-set until NIN's permission, then ICMR-NIN.
- **The doctor's overrides** sit on top of the active set: per nutrient, a value, a reason, who and when.
- **Energy and protein** follow the active source's method (for example protein per kg of body weight); the method and its factors live in `core/rules.ts` with citations.

## 6. Permission request to NIN (draft)

For the owner to adapt and send to the Director, ICMR-National Institute of Nutrition, Hyderabad.

> **Subject:** Permission to use IFCT 2017 and ICMR-NIN 2020 values in a free, non-commercial family health app
>
> Dear Director,
>
> I am a medical doctor building Health Director, a free, non-commercial, open-source web app with which my family plans meals and follows nutrition and exercise. All personal data stays on each person's own device. [link to the source code]
>
> I request written permission to use, inside the app:
>
> 1. food composition values from the *Indian Food Composition Tables 2017* (Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K; National Institute of Nutrition, 2017), for the foods we eat; and
> 2. the reference values (EAR, RDA, AI and TUL) from *Nutrient Requirements for Indians: Recommended Dietary Allowances and Estimated Average Requirements* (ICMR-NIN Expert Group, 2020).
>
> Both would be cited in full wherever their values are shown, and neither would be used commercially. I will gladly follow any conditions you set.
>
> Yours sincerely,
> [name, qualification, registration number, contact]
