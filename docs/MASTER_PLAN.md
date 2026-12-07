# Health Director: the master plan

**Status: plan only. Nothing in this document is built yet.** It records every decision taken so far: from 1 Dec 2026, revised from first principles on 7 Dec 2026, then settled item by item with the owner. It replaces the roadmap in [PLAN.md](PLAN.md). In phase 0 it is split into the documents listed in section 25, and those then become the authority.

The current code (`source/`, `build/`, `tests/`, `index.html` at commit `b0d5269`) is still the gym tracker described in [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md). Until phase 1 starts, [AGENTS.md](../AGENTS.md) describes that code correctly.

## How to use this document in a new session

1. Read this whole document, then [AGENTS.md](../AGENTS.md).
2. The reference repositories are for learning only, and are filtered through this app's needs (section 6). Appendix C lists what was read in each.
   - Practice Director, Study Director and Calendar are public:
     ```bash
     GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/Practice-Director
     ```
     ```bash
     GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/study-director
     ```
     ```bash
     GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/oneshubhamt/calendar
     ```
   - Ayana (`oneshubhamt/my-ayana`, branch `funny-shannon-2`) is private and needs the owner's access.
3. Section 3 holds every decision; section 26 lists everything deliberately deferred; section 27 lists what the owner still has to supply.
4. The next piece of work is **phase 0** (section 24).

## Contents

1. Who it is for
2. What the owner asked for
3. Decisions
4. How this plan was made
5. What the app is for, and the test for everything in it
6. What is taken from each repository, and what is left
7. Principles of the experience
8. People, profiles and presentations
9. Your mother: the Simple presentation
10. Your friend: the Gym presentation
11. You: the Everything presentation
12. The day: slots, choices, repeat rules and occurrences
13. Food and nutrients
14. Plan checks
15. Exercises, the library and SVG art
16. Reminders
17. What is stored
18. Storage: IndexedDB and localStorage
19. Where everything lives
20. Charts, motion and look
21. The shape of the code
22. Build, hosting and release
23. Design without boards
24. Phases
25. How the building is run
26. Deliberately later
27. What the owner still has to supply
- Appendix A: what exists today
- Appendix B: lessons from the illustration planner
- Appendix C: reference repositories and what was read

---

## 1. Who it is for

One app, many people. Each person sees only the parts that matter to them.

| Person | Role | What matters to them |
|---|---|---|
| The owner | A doctor. Builds and runs the app. | Everything: training, food, macros and micros, planning for family |
| The owner's sister | A physiotherapist | Writing exercise plans for their mother, and seeing how they went |
| The owner's mother | Reads Hindi, plus very simple English of 3–4 words at most; struggles with technology | Food, gentle exercise, yoga, walking. **Ease of use for her is priority number one.** |
| The owner's father | — | Whatever fits; picks a presentation |
| The owner's friend | Wrote the original app (Plate Log) for gym tracking; has given permission; flexible | Gym only. **Must not be annoyed by new features.** |

The owner and the sister prescribe; the app (and Claude, while building it) points out mistakes in what they prescribe. They decide.

## 2. What the owner asked for

Collected from the conversation, in the owner's terms.

- **What it covers:** a health app for the family: workouts, gym, exercise, yoga, walking and cardio, food and meal planning.
- **Nutrition:**
  - **Macros and micros, robust from the beginning,** not a trivial energy-and-protein model.
  - **The food library matters.**
  - Targets come from the recommended allowances of an authoritative source. They are indicative and suggestive, never forced.
- **Different layouts per person.** Your friend sees the gym layout, you see what matters to you, and your mother sees food plus gentle exercise, yoga and walking.
- **Your mother:**
  - Hindi, no walls of text, very simple and intuitive.
  - Side-by-side Hindi and English looked ugly.
  - She won't understand turning tabs on.
- **Planning:**
  - **Slots across the day** (breakfast, lunch, snack, supper) matter more than weekly planning.
  - Planning must stay flexible, because sticking to a fixed week is hard.
- **Prescribing:**
  - Your sister and you prescribe your mother's exercise and food, and Claude guides and corrects.
  - For now plans are hardwired in the repo, but the design stays generic so later prescriptions can be imported.
- **Libraries in depth:** exercises and foods. Beautiful SVG art and animation showing how each exercise is done and which muscles it works. The existing muscle-map SVGs are loved.
- **The quality bar:**
  - Generic, extensible, well abstracted, well designed, in TypeScript and modular.
  - Polished and informative, not basic.
  - Functional as fast as possible.
- **What to leave out for now:** print, JSON export and import, and downloads.
- Optional, but **not so optional that features become invisible**.
- The public repo is fine.
- Existing tests, fixtures and repo rules do not bind the redesign: app development wins. Always ask the owner first.
- **Learning from the other repos** (Practice Director, Study Director, Calendar, Ayana) is learning only, filtered through what this app needs. It has its own identity.
- **IndexedDB** is the main database. `localStorage` is fine for startup mirrors and recovery markers.
- **Firebase hosting**, as in Study Director. No bloat.
- **Look:** visually appealing and tasteful, nothing overdone. Streak, flame and confetti are kept as an optional setting.
- **Fasting days across the Hindu calendar** are wanted, but much later, as their own programme.
- **No old devices:** everyone uses a device from 2022 or later.
- **Record everything properly:** decisions, plan, architecture, engineering and details must be written down thoroughly. A UI design sheet up front is not the priority.

## 3. Decisions

### The decision log

Newest last. Reversals are marked.

| Date | Decision |
|---|---|
| 1 Dec 2026 | Plan from scratch. The uploaded planner HTML was only an illustration and is set aside (Appendix B). |
| 1 Dec 2026 | One app for many people, each with a presentation of their own (section 8). |
| 1 Dec 2026 | Your mother's experience comes first. Hindi only for her, never side by side with English. |
| 1 Dec 2026 | Your friend keeps the **same layout in the new look**. |
| 1 Dec 2026 | **Cheer** (streak flame, confetti, PR banner) is an optional setting, **Lively by default for everyone**. For your mother, confetti comes only when her whole day is kept. |
| 1 Dec 2026 | Nutrient sources: ICMR-NIN 2020 for targets, IFCT 2017 for Indian foods, USDA FoodData Central for gaps. Each licence is checked before any of its data is bundled. |
| 1 Dec 2026 | **Hosting on Firebase,** in a project of its own, separate from Study Director. The owner deploys by hand, and credentials never enter the repo. |
| 1 Dec 2026 | The single generated `index.html` is **replaced by a built, installable, offline web app**. |
| 1 Dec 2026 | **IndexedDB is the main database.** `localStorage` holds only disposable or device-only things (section 18). |
| 1 Dec 2026 | Keep **Copy backup / Restore** in the Gym presentation's More screen until a real backup system exists. |
| 1 Dec 2026 | Code may be copied from Ayana (owner's permission), recorded in `PROVENANCE.md`. |
| 1 Dec 2026 | Modern browsers only; every device in use is from 2022 or later. |
| 1 Dec 2026 | Fasting days across the Hindu calendar: wanted, as a separate programme (section 26). |
| 7 Dec 2026 | **No hero.** Reverses the hero decisions of 1 Dec. Instead, the slot or exercise that is due now leads Today, drawn larger. |
| 7 Dec 2026 | **No one-line reader (+ bar) for now.** Logging food is one tap on a planned choice, or a food search that forgives spelling. A reader is reconsidered only once the app is fully functional, if ever. |
| 7 Dec 2026 | **Data model: Practice Director's kinds** (library, records, facts, worked out), **plus three ideas from Ayana**: repeat rules with quotas; occurrences keyed by plan item and day; whole-number quantities. |
| 7 Dec 2026 | **Dropped from Ayana:** the links store and roles, change stamps, conflict tracking, merging, change history, learning data, history compaction. |
| 7 Dec 2026 | Every record carries a format number. Data written by a newer version is left untouched (Study Director). |
| 7 Dec 2026 | **Undo is simple** (Practice Director): undo the last action for a few seconds, from memory, and edit any record afterwards. |
| 7 Dec 2026 | Each person's data is kept separate from the start. The person switcher is deferred. |
| 7 Dec 2026 | Keep the `localStorage` startup copy (no flash at startup) and the cleared-database marker. |
| 7 Dec 2026 | Safety-net snapshots are deferred. |
| 7 Dec 2026 | **The Calendar library is not copied in now.** Reverses the 1 Dec decision to copy it. Reasons in section 16. Repeat rules keep the shape of the calendar standard, so Calendar's views can be added later if the Care presentation needs them. |
| 7 Dec 2026 | **No built-in `Temporal` dates.** Reverses the 1 Dec decision. Every date here is a local day or time in India, so `Intl` and small helpers suffice. |
| 7 Dec 2026 | **Three presentations:** Gym, Everything, Simple, defined as data. **One look, light and dark**, with no per-person skins. **Care is definitely coming**, slightly later (phase 5). |
| 7 Dec 2026 | Keep the For family door, "set up for someone else", the word-limit checks and the English/Hindi word list. |
| 7 Dec 2026 | **Nutrients: broad and robust from the start** (section 13). Plan checks: robust but not burdensome, as a registry of sourced rules (section 14). |
| 7 Dec 2026 | Exercise library and the jointed SVG figure: definitely. |
| 7 Dec 2026 | **Charts: looks decide.** Our own SVG charts by default; a charting library only if a chart cannot look right without one (section 20). |
| 7 Dec 2026 | **Your friend's old data:** no import is owed, and the code is never bent for migration. He is flexible. |
| 7 Dec 2026 | Code rules kept: pure core, commands only, one table of kinds, nothing worked out is stored, one rules file, a dependency-direction test. |
| 7 Dec 2026 | **"Instant, then true":** a tap shows at once and is saved behind it. |
| 7 Dec 2026 | **Reminders: simple but effective** (section 16). |
| 7 Dec 2026 | **No design boards up front.** The design system is built straight in code and reviewed on real screens (section 23). Everything else is written down thoroughly. |
| 7 Dec 2026 | Firebase hosting, one file for release identity, self-hosted fonts, tests matched to what is at stake: kept. |
| 7 Dec 2026 | Everything deferred is noted in section 26, so none of it is lost. |

### Open

Nothing is open. The owner will discuss nutrients in more depth later; section 13 is the starting design for that conversation.

## 4. How this plan was made

1. **1 Dec 2026, first pass (plan only).**
   - Read: Health Director (commit `b0d5269`) and the uploaded `daily_dinacharya_food_movement_planner.html`.
   - Proposed: optional modules inside the current app.
   - Owner's response: the HTML was only an illustration; plan from scratch.
2. **1 Dec, second pass.**
   - Read: Practice Director's product plan, design system, screens and data rules; Study Director's profiles, skins and storage rules; Calendar's data model and integration rules.
   - Saved as the first version of this document (`2dbc9d2`).
3. **1 Dec, Ayana.**
   - Read Ayana's data design, reader and hero (`funny-shannon-2`, `c9b385d`) at the owner's request.
   - Added a sky hero and a one-line reader (`d4d1d70`).
   - The owner then made the hero the app's own (`1e15ebe`).
4. **7 Dec, meta-analysis.**
   - The owner asked for a first-principles review: carry over only what this app needs.
   - Every item was tested (section 5) and given a verdict.
   - The owner settled each verdict. This document is the result.

## 5. What the app is for, and the test for everything in it

**A calm daily companion for food and movement, for each person in the family, organised around the slots of their day.**

It has five jobs:

1. Show each person what to eat or do now, and let them record it in one tap. *(Your mother)*
2. Log gym sets fast and show progress. *(Your friend)*
3. Turn what was eaten into a full nutrient picture against Indian reference values. That is arithmetic nobody does in their head. *(You)*
4. Let family write plans (food choices per slot, an exercise prescription), and catch mistakes in them. *(You, your sister)*
5. Teach each exercise with good art: how to do it, and which muscles it works. *(Everyone)*

**The test for anything we carry over:**

1. **Who needs it now?** If nobody needs it in the first phases, it waits (section 26).
2. **What breaks without it?** If nothing breaks, it's a nice-to-have.
3. **What does it cost** in code, upkeep and screen clutter?
4. **Is it hard to add later?** Anything that shapes stored data is decided now: what is stored, ids, units, keeping people apart, occurrence keys, format numbers. Screens and features wait until they are needed.

## 6. What is taken from each repository, and what is left

| From | Taken | Left |
|---|---|---|
| **Practice Director** | **Feel:** the app offers and the person decides; recorded as it happens and fixable afterwards; one main thing per screen; plain words, a fact first and then the choice; no guilt; honest numbers. **Data:** the kinds (library, records, facts, worked out, never stored). **Code:** pure core, commands only, one table of kinds, one rules file, a dependency test, budgets, simple undo. **Process:** docs are the authority, packages per session, STATUS for continuity. | The memory schedule and everything exam-specific; the full 43-board design pass; strict no-streak austerity (this app allows tasteful celebration) |
| **Study Director** | Profiles, each person's data kept apart; the idea of presentations; format numbers, and leaving newer data untouched; noticing a cleared database; the `localStorage` startup mirror; self-hosted fonts; Firebase staging and one release-identity file; tests matched to stakes; contrast checks; safe areas | Several skins; Drive sync (later, section 26); its notes, timer and planner |
| **Calendar** | The shape of repeat rules (the calendar-standard subset), and its rule that a calendar shows the app's data and never keeps its own copy, for when its views are added | The library itself, for now (section 16) |
| **Ayana** | Repeat rules with **quotas**; **occurrences keyed by plan item and day**; **whole-number quantities**; "instant, then true"; "tap, don't type; type, don't fill in forms"; how it draws SVG (pure views, layers, arrival in beats, seeded variation, a still frame under reduced motion), applied to exercise figures; its astronomy code, for the later fasting-days programme | The hero; the + bar reader; the links store, change stamps, merging, history, learning data, compaction; built-in `Temporal`; its screens, words and look |

## 7. Principles of the experience

1. **The app offers; the person decides.** Plans written by family are suggestions with reasons. Nothing is forced.
2. **Recorded as it happens, fixable afterwards.** One tap marks something done. Any record can be corrected later.
3. **Tap, don't type; type, don't fill in forms.** One meaningful tap for the common thing. A search for anything else. A form is the last resort.
4. **Instant, then true.** A tap shows in the same frame and is saved behind it.
5. **Nothing to set up before first use.** Whoever sets the app up for someone else carries the setup.
6. **One main thing per screen.** On Today, the slot or exercise that is due now leads, drawn larger. Detail is one tap away.
7. **Plain words.** A fact first, then the choice. No jargon, no exclamation marks, no filler.
8. **No guilt.** "Not today" instead of "missed". A broken streak is simply not shown. Missing data is never counted as failure.
9. **Honest numbers.** Every number says what it is counted from, and what it lacks ("about 48 of 55 g · 3 of 4 meals counted"). Nutrient figures are indicative, with their source.
10. **Each person sees their own app.** Features appear because of who the person is, not because they found a switch.
11. **Motion explains, never decorates.** Exercise figures move because they show how something is done. Everything else moves only to show what changed.
12. **Beautiful and tasteful.** Warm, with illustrations, the muscle map, food icons, gentle motion and optional celebration. Nothing overdone.
13. **Offline, on phone and laptop.**

## 8. People, profiles and presentations

### Profiles

- Each person's data lives in its own IndexedDB database from the start (section 18).
- A device keeps a list of profiles. A profile id (`prof_<name>_<time>_<random>`) never changes with the name.
- There are no accounts and no passwords; this is not a privacy lock.
- For now each device has one profile. The "Who's using?" switcher comes only when a device is shared (section 26).

### Presentations

A presentation is plain data: which screens appear and in what order, what Today shows, the language, the text size, the Cheer level, and how many numbers appear. There is **one look**, in light and dark, for every presentation.

| Presentation | For | What they see |
|---|---|---|
| **Gym** | your friend | The same screens and flows as today's Health Director, in the new look (section 10) |
| **Everything** | you | Today (slots, the workout, a nutrient summary), Food, Training, Body, More (section 11) |
| **Simple · सरल** | your mother | Hindi, very large text, one scrolling day of big cards, no tab bar, no numbers, no settings in sight (section 9) |
| **Care** (phase 5) | your sister, and you as doctor | The people you plan for, the libraries, a plan builder, how plans went |

Your father picks whichever fits. A profile stores its presentation plus any changes to it.

```ts
type PresentationId = 'gym' | 'everything' | 'simple';          // 'care' in phase 5

interface Presentation {
  id: PresentationId;
  lang: 'en' | 'hi';
  scale: number;                  // text and touch size; Simple is the largest
  theme: 'auto' | 'light' | 'dark';
  places: PlaceId[];              // tab bar order; [] means no tab bar (Simple)
  today: SectionId[];             // what Today shows, in order
  numbers: 'none' | 'simple' | 'full';
  cheer: 'off' | 'gentle' | 'lively';
  input: { stepper: boolean; quickLog: boolean; voice: boolean };
}
```

- **Screens and Today sections are registered once.** Each declares the data it needs, and presentations name them by id. Changing where a button sits for one person changes data, not code.
- **First run:**
  1. Two big buttons: **हिंदी** and **English**.
  2. "Who is this for?", with the presentations as picture cards.
- **"Set up for someone else":** you pick Simple, choose her plan, add her reminders and hand her the phone.
- **The For family door:** in the Simple presentation, settings sit behind a small "For family" door at the very bottom (for example, behind a long press).
- Anyone can be moved to another presentation, or given one more screen, from settings.

## 9. Your mother: the Simple presentation

Her screen is one scrolling day of cards in time order. The card that is due now is large; the others are compact. A strip at the top shows her day, each slot filling as it is kept.

```
मंगलवार, 2 दिसंबर
☀️ ● 🚶 ○ 🍲 ○ 🍵 ○ 🌙 ○                 her day: kept ● still to come ○

┌──────────────────────────────┐
│  सुबह की सैर · 15 मिनट          │   due now: drawn large
│  [moving figure, walking]     │
│  [   ✓ हो गया   ]   आज नहीं    │
└──────────────────────────────┘
🍲 दोपहर का खाना · 1 बजे   दाल, रोटी, सब्ज़ी      later: compact
```

- **Words:**
  - At most 3–4 words per label.
  - Hindi only.
  - Everyday spoken Hindi, the words she would say aloud.
  - Never "missed": she sees "आज नहीं" (not today).

  These are checked in code: a Simple label over the limit, or a missing Hindi word, fails the test run.
- **"कुछ और खाया" (ate something else):** 3–4 pictures from her plan, plus "something else".
- **Pain check:** after an exercise, an optional "दर्द?" (pain?) with three faces.
- **Sizes:** base text about 20–22 px, main buttons 56–64 px tall, one action per card, high contrast.
- **No numbers** unless the family turns them on.
- **Dates and times** in Hindi via the browser's `hi-IN` formatting. Digits as she reads best (section 27).
- **Cheer: Lively.** A tick pops and a kind word appears; confetti only when the whole day is kept.
- **Reminders:** section 16.
- **Done means she used it unaided.**

## 10. Your friend: the Gym presentation

- **The same layout as today, in the new look:**
  - Today's workout cockpit: the stepper, repeat last set, quick log ("bench 60 x 8"), voice log, finishing a workout;
  - the muscle map;
  - the weekly plan by muscle;
  - Lifts cards with charts;
  - Body: measurements, strength standards, DOTS, the pull-up standard;
  - More: insights, the 12-week heatmap, settings, Copy backup / Restore;
  - the rest timer, plate calculator and welcome splash.
- His quick-log grammar stays as it is (today's `parseQuickLog`).
- **Cheer: Lively,** as today: the streak flame (weeks trained), confetti on finishing a workout, the gold PR banner.
- **Tests:** the main journeys are proven in a browser (logging a set three ways, building a day's plan, reading a lift card, saving a body entry). As elsewhere, tests follow what is at stake.
- **His old data:** no import is owed. If he ever wants his history, a one-off converter can be written *outside* the app's core, from his Copy backup text. The data model is never bent for it.

## 11. You: the Everything presentation

- **Today:** your slots (the due one leads), your workout cockpit, and a nutrient summary for the day and the week.
- **Food:** your slots and choices, the food library, dishes, nutrients in full, and plan checks.
- **Training:** the Gym screens.
- **Body:** measurements.
- **More:** settings.
- **Adding food:** one tap on a planned choice, or the **food search** (section 13).

## 12. The day: slots, choices, repeat rules and occurrences

- **Slots:** each person has their own (for example wake-up, breakfast, mid-morning, lunch, evening snack, dinner, bedtime, a morning walk, evening yoga, a workout), each with a usual time and a kind: meal, movement or other.
- **Plan items:** what a person means to eat or do. Each has:
  - the slot it belongs to;
  - **2–4 acceptable choices** (a food, dish, supplement or exercise, each with an amount);
  - an optional repeat rule;
  - optional start and end dates;
  - who wrote it, and a note.
- **Repeat rules** (from Ayana, shaped like the calendar standard so Calendar can show them later):
  - a **schedule:** every day, chosen weekdays, every N days or weeks, for a count or until a date, with exceptions;
  - a **quota:** N times per day, week or month, "whenever suits". Progress is what was kept in the current span; nothing is "missed" on a particular day.
- **Rotation:** Today suggests one choice per slot, rotated by date (fixed, so every device agrees). "Suggest another" moves to the next.
- **Occurrences:** each day's instance of a plan item has a fixed key: `item id : day : slot`. Recording it, moving it to the evening, or marking it "not today" all refer to that key. It is right from day one because it shapes stored data.
- **What is due, kept or "not today"** is worked out from the rules and the facts, never stored.
- **The day runs from 04:00 to 04:00,** so a late dinner counts on the right day. The time zone is a setting filled in from the device.
- **Dates:** days are `YYYY-MM-DD` strings, times `HH:MM`, instants milliseconds. Arithmetic uses `Intl` and small helpers, not built-in `Temporal`.

## 13. Food and nutrients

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
- **Sources** (licences checked before bundling):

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

## 14. Plan checks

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

## 15. Exercises, the library and SVG art

### One library

Today's gym lifts (about 90) plus walking, yoga, physio movements and breathing. Each exercise has:

- names in Hindi and English, other names, and short steps in both;
- its kind: strength, cardio, yoga, mobility, balance, stretch or breathing;
- the muscles worked, primary and secondary, on the existing 12 muscle groups;
- equipment, and position (chair, floor or standing);
- its dose type: reps × sets, time or distance;
- precaution tags;
- its art.

### A plan your sister writes

For each exercise: the dose, a schedule or quota, the slot, start and end dates, progression notes, and the author. Hardwired in the repo for now.

### Facts

Done, partly or not today, with the optional pain faces.

### The jointed figure

- The current procedural body SVG becomes a figure with joints (neck, shoulders, elbows, wrists, spine, hips, knees, ankles), in front and side views, with props (chair, mat, dumbbell).
- **A pose is a set of joint angles.** An animation is 2–5 poses with timings. Art is numbers, not hand drawing, so it scales to hundreds of exercises, and Claude can draft poses.
- **The muscles worked glow** in the muscle-group colours.

### How it is drawn (learned from Ayana)

- Each part is a pure function from a model to SVG, with a small controller for motion and touch.
- Vector only; gradients rather than blur; few merged shapes rather than hundreds.
- Moving parts sit on their own layers and move by transform and opacity only.
- Arrival in staggered beats with a shared ending.
- Small free choices are seeded, never random.
- Reduced motion shows the key poses as still frames.
- Each figure has a one-sentence description for screen readers.

### Later

A development-only pose bench for adjusting angles by eye.

## 16. Reminders

**Simple but effective.** A web app cannot ring while it is closed without a server, so reminders live in the phone's own calendar.

- **"Add reminders" at setup** (usually by family, in "set up for someone else") turns each slot time into a repeating calendar event with an alert:
  - **iPhone and iPad:** one calendar file holding every slot, each repeating daily, imported in one tap.
  - **Android:** one "Add to Google Calendar" link per slot, which opens the calendar ready to save with the daily repeat. Google Calendar's Android app does not open calendar files directly.
- **A slot's time changes:** the app says "update the reminders" and offers the same step again.
- **While the app is open:** the due slot leads Today. That is the in-app reminder.
- **Fallback:** phone alarms set by family.
- **Checked on her actual phone** in phase 2.
- **The calendar file is written by a small writer of our own** (about 60 lines), not Calendar's `ics.ts`, which depends on that library's core, sync and internal modules.

**Why Calendar is not copied in now (7 Dec):** the app plans by slot, not by time block, so a week is 7 days × slots, which we draw ourselves. Repeats with no time-zone handling are a few dozen lines. How closely plans were followed is our own arithmetic. Copying about 21,000 lines to use a sliver would be bloat. Its week and month views are reconsidered when the Care presentation needs long-range planning; the repeat-rule shape is kept compatible for that.

## 17. What is stored

Practice Director's kinds, with Ayana's three ideas.

| Kind | Examples | How it's kept |
|---|---|---|
| **Library** | nutrients, foods, dishes, supplements, exercises, poses, icons, ICMR-NIN tables, strength standards, plans written by family | Versioned files in the repo, shipped with the app; never in anyone's database |
| **Records** | settings (one per key), slots, plan items with repeat rules, own foods, dishes and exercises, targets the doctor sets, profile details, notes | Replaced in place |
| **Facts** | eaten, done, partly, not today (with pain), a set logged, an activity, a body measurement, a workout started or finished | Written once, corrected in place |
| **Worked out** | due, kept and not-today states; rotation; nutrient totals, coverage and averages; check findings; personal records; streaks; muscle volume; what leads Today | **Never stored** |

### The envelope

Every record and fact carries:

| Field | Holds |
|---|---|
| `id` | from `crypto.randomUUID()` |
| `kind` | which kind it is |
| `v` | its format number |
| `at` | when it changed (records) or happened (facts) |
| the kind's fields | its own data |

### References and quantities

- A fact that keeps a plan item holds its **occurrence key** (`item:day:slot`).
- **What** it was is a **library or own-item id**, never free text, except an honest "something else" note.
- **Quantities are whole numbers** of a base unit, plus the home measure and count as written: `{ g: 300, as: { measure: 'katori', count: 2 } }`.
- **Lifted and body weight in whole grams.**
- **Missing is stored as missing.**

### The table of kinds

Every kind is declared once in `domain/`, with its fields, its codec (checked on every read and write) and its format number. Data in a format this version can't read is left untouched and never written over. The app says to update.

### Undo

The last command's inverse is held in memory for a few seconds ("Undo" at the foot of the screen). After that, the record itself can be edited.

```ts
type Text     = { en: string; hi?: string };
type Quantity = { base: number; unit: BaseUnit; as?: { measure: string; count: number } };
type Slot     = { id: string; name: Text; time?: string; kind: 'meal' | 'move' | 'other' };
type Choice   = { ref: string; amount: Quantity };
type Repeat =
  | { type: 'schedule'; every: 'day' | 'week' | 'month'; interval: number;
      weekdays?: number[]; count?: number; until?: string; except?: string[] }
  | { type: 'quota'; per: 'day' | 'week' | 'month'; times: number; until?: string };
type PlanItem = { slot: string; choices: Choice[]; repeat?: Repeat; from?: string; to?: string;
                  by: string; note?: Text };
type Fact     = { occ?: string; what?: string; other?: Text; amount?: Quantity;
                  state: 'done' | 'partly' | 'not-today'; pain?: 0 | 1 | 2 };
```

## 18. Storage: IndexedDB and localStorage

### IndexedDB, the main database

| Database | Stores | Holds |
|---|---|---|
| `health-director` (one per device) | `profiles`, `device` | The profile list, the active profile, the device id |
| `health-director~<profile scope>` (one per person) | `records` | Records. Index: kind |
| | `facts` | Facts. Indexes: day; kind and day; occurrence key |
| | `settings` | One entry per setting |
| | `meta` | The database format and this device's markers |

- **One write path:** a command reads, decides and writes in one transaction, whole or not at all, with every value checked by its kind's codec. Screens never touch the database.
- **Tabs:** writes are serialised with Web Locks, and other tabs are told of changes over `BroadcastChannel`, so two tabs never interleave half a write.
- **Persistent storage** is requested (`navigator.storage.persist()`) at the first real save. If refused, one plain line explains it.

### localStorage, disposable and device-only

| Use | Holds |
|---|---|
| **Startup mirror** | Theme, language, text scale, presentation and active profile, so the first paint has no flash. It is repaired from IndexedDB, and a test fails if it is ever read as the truth. |
| **This device only** | Hints seen, permissions asked |
| **Storage health** | When data was last saved here. If IndexedDB is later found empty while this says data existed, the app says plainly that the browser cleared it. Until backups exist (section 26), there is nothing to restore from, and plans written by family come back from the app itself. |

**Every place data lives is listed once** in a registry, and a test fails on any store or key used without being listed.

## 19. Where everything lives

| What | Where |
|---|---|
| App code and styles | Built files on Firebase, cached by the service worker for offline use |
| Fonts | `woff2` files in the repo with their licences, served by us |
| Library content (nutrients, foods, dishes, exercises, plans, reference tables) | `content/` as typed TypeScript or JSON, validated by tests, built into files loaded per screen, cached offline |
| The jointed figure and muscle shapes (drawing code) | `source/ui/art/` |
| Poses and icons | `content/art/` |
| Personal data | IndexedDB per person |
| Startup mirror, device-only choices, storage health | `localStorage` |
| Nothing | CDNs |

## 20. Charts, motion and look

### Charts

**Looks decide.** By default, a small SVG chart kit of our own, in `source/ui/kit/charts/`:

- lines with a soft fill, bars and sparklines;
- rings and bands for nutrients;
- the heatmap and strength-standard bars (already our own);
- a week strip.

It works offline, matches the design and animates with CSS. If a chart cannot look right without a library, one is adopted, kept in the repo, with the owner's OK. Chart.js 4.4.1, loaded from a CDN today, is 200,807 bytes (about 69 KB compressed) and vanishes offline, so it is not kept by default.

### Motion

Our own: CSS transitions, the Web Animations API, SVG transforms for figures. No animation library. One easing curve and a few named durations. Everything is off under reduced motion.

### Look

- **One look, light and dark,** from one set of colour roles.
- Calm structure (Practice Director), with warmth: illustrations, the muscle map, food icons, optional celebration.
- The existing muscle-group colours stay.
- **Type:** Latin and Devanagari that sit well together, tabular figures, nothing below 12 px. Candidates: Inter with Noto Sans Devanagari, or a family covering both scripts, such as Mukta or Hind (OFL). Chosen on real screens, after a reading test with your mother.
- **Contrast:** WCAG AA in both themes. Touch targets at least 44 px; larger in Simple.

## 21. The shape of the code

```text
source/
  domain/        the table of kinds: fields, codecs, format numbers
  core/          pure: no screen, no storage, no clock (the date is passed in), no randomness
    rules.ts     every threshold and number, named, with its reason and source
    kernel/      ids, the 04:00 day, dates (Intl and small helpers)
    plan/        slots, choices, rotation, schedules and quotas, occurrences
    nutrition/   composition, dishes, targets, intake, coverage, averages, bands
    checks/      the plan-check registry
    training/    today's metrics (agg, target, sug, streak, e1, standards, DOTS, plates, quick log)
    search/      food search: spelling and sound keys
    derive/      what each screen shows, worked out from records, facts and the library
  data/          IndexedDB and localStorage: the only code that touches storage; the one write path
  app/           commands (the one way anything is written), undo, profiles, presentations, start-up
  ui/kit/        colour roles, components, router, motion, SVG charts, the English/Hindi word list, the kit gallery
  ui/art/        the jointed figure and muscle shapes
  ui/places/     screens: today, food, training (lifts), body, more
  ui/presentations/  gym, everything, simple (data only)
content/         the library: nutrients, foods, dishes, supplements, exercises, plans, reference tables, art
```

**The rules of the code:**

1. `core` is pure. The same inputs always give the same result.
2. A screen never writes to storage; it issues a command, which writes in one transaction, whole or not at all.
3. Every kind is declared once, in `domain/`.
4. Dependencies point one way: `ui` → `app` → `core` → `domain` ← `data`. A test reads the import graph and fails on a wrong arrow.
5. Nothing that can be worked out is stored.
6. Every number lives in `core/rules.ts`. Reference tables live in `content/` with their sources.
7. Every word on screen comes from the typed word list. `hi.ts` must have every key of `en.ts`, so a missing Hindi word is a compile error. Simple-presentation labels are checked for the word limit.
8. Presentations are data.

TypeScript stays strict (TypeScript 7, all current compiler flags), with type-aware linting.

**Copied from Ayana, only when a package needs it,** and recorded in `PROVENANCE.md`: small pure helpers (for example the repeat-rule expansion and the quota periods). For the later fasting-days programme: astronomy. Never its screens, words or look.

## 22. Build, hosting and release

- **Build:** esbuild (already used), ES modules with code splitting, so each screen and the library load only when used.
- **Offline:** a hand-written service worker of about a hundred lines: the app shell first, then each screen's files and the library as they are first used.
- **Installable:** a web app manifest with icons. It opens straight into the person's Today.
- **Updates:** a new version waits for a reload, and one calm line says it is ready.
- **Output** goes to `dist/`, never committed.
- **Hosting:** a Firebase project of its own, staged by `build/stage-firebase.mjs` (modelled on Study Director), with hosting headers and a local launcher. `release.config.mjs` is the only source of release identity. The owner deploys by hand.
- **What goes:**
  - the single-file `index.html` build and its byte-equality check;
  - the CDN links;
  - the smoke tests tied to the single file.

  The pure-logic tests of `tests/core.test.mjs` move with the code they test.
- **A start-up check** names any missing browser feature and asks for an update rather than failing silently.

## 23. Design without boards

To reach a working app fast and save effort, there is **no mock-up pass**:

- **The design system is built straight in code:** colour roles, type, spacing and motion tokens, and the kit's components.
- **A development-only kit gallery** shows every component in both themes and at the Simple scale. It serves as a living design sheet at almost no cost.
- **Review happens on real screens:** screenshots at 390, 820 and 1440 px in both themes, looked at by the owner.
- **The risk** is rework if the direction is wrong. It is reduced by showing the first real Today screens early: the end of phase 1 for your friend, the middle of phase 2 for your mother.

## 24. Phases

Each phase leaves something usable daily.

| Phase | Delivers | Who can start using it |
|---|---|---|
| **0 Groundwork** | This plan split into the documents of section 25. `AGENTS.md` and `CLAUDE.md` rewritten. Licence checks for IFCT 2017, ICMR-NIN 2020 and USDA FoodData Central. The nutrient registry specified. | — |
| **1 Foundations and Gym** | The new project shape (section 21). The table of kinds and the IndexedDB store, per person, with format numbers, the one write path and simple undo. Presentations and the word list. The design kit with its gallery and SVG charts. The **Gym presentation, same layout in the new look**. The installable app, Firebase staging and release identity. | Your friend |
| **2 Your mother** | Slots, choices, schedules, quotas and occurrences. Her plans, hardwired. The Simple presentation in Hindi: one-tap recording, "not today", the pain faces. "Set up for someone else", the For family door, reminders. **Done when she has used it unaided.** | Your mother |
| **3 Food and nutrients** | The nutrient registry; the food library seed; dishes with yield; home measures; supplements. ICMR-NIN targets with the average requirement, RDA and upper limits. Intake with coverage, and 7- and 28-day averages. Food search. The plan-check registry. The Everything presentation. | You, your father |
| **4 Exercise library and art** | The single library, exercise pages, the jointed SVG figure with poses and animation, glowing muscles | Everyone |
| **5 Care** | The Care presentation, a plan builder, plans sent between phones as files and imported, seeing how a plan went | Your sister, you |

Each phase is checked in screenshots at 390, 820 and 1440 px, in both themes and in every presentation it touches. The core logic has tests.

## 25. How the building is run

### The documents

Recorded thoroughly, as the owner asked. Phase 0 splits this plan into:

| Document | Holds |
|---|---|
| `docs/PLAN.md` | What the app does, per presentation |
| `docs/DATA.md` | The kinds, the envelope, storage, the write path |
| `docs/NUTRITION.md` | The nutrient registry, composition, dishes, targets, intake, sources and licences |
| `docs/CHECKS.md` | Every plan check, with its source and thresholds |
| `docs/ARCHITECTURE.md` | Code shape, rules of the code, build, hosting, release |
| `docs/DECISIONS.md` | The decision log, with reversals |
| `docs/STATUS.md` | Where the building stands, updated by every session |

The documents are the authority. If code and a document disagree, a session says which is wrong. When behaviour changes on the owner's word, the document changes in the same commit.

### A session's routine (Practice Director)

1. Read `CLAUDE.md`, `docs/STATUS.md` and its package.
2. Say what it will build, and ask what is truly the owner's to decide.
3. Build, with tests beside the code.
4. Prove it: checks pass; screenshots looked at.
5. Update `STATUS.md`, commit, push to `working`.
6. Report: what works, what to try, what was left out, any question.

A session stops and asks when:

- documents contradict each other;
- a new dependency seems needed;
- a stored format would change after real use;
- anything would delete data;
- content it needs does not exist.

### Done means

- Types, lint, the dependency test, unit tests and the budgets pass.
- Screens are looked at in three widths and both themes.
- Every control works by keyboard, shows focus, has a name, and is at least 44 px to touch.
- Nothing worked out is stored, and nothing is written except through a command.
- For Simple: a real try with your mother.

### Budgets

| Measure | Budget |
|---|---|
| Tapping the icon to a usable Today, offline, after the first visit | Under 1 second on a phone |
| Any tap to a visible response | Under 0.1 second |
| Working out a year of facts | Under 0.2 second on a phone |
| App shell and Today, compressed | Under 150 KB |
| One person's data after a year | Under 5 MB |

Each budget has a test.

### Tests follow what is at stake

| Code | Test |
|---|---|
| Pure logic (plan, nutrition, checks, training, search) | Node's test runner, with fixtures |
| Storage, commands, undo, format numbers | Tests at the right layer, including failure part-way |
| Each plan check | A fixture that triggers it and one that does not |
| Journeys per presentation | Playwright with Chromium |
| Safari on iPhone and iPad | The owner, from a short list at each phase's end |

## 26. Deliberately later

None of these is lost; each is built when a real need appears.

| Item | Note |
|---|---|
| **Care presentation** | Phase 5: definitely |
| Plans and results sent between phones | With Care: files first |
| Sync between devices | Study Director's engine, once its overhaul is done |
| Backups and safety-net snapshots | A real backup system replaces Copy backup / Restore |
| Reminders inside the app | Only if calendar events and alarms prove not enough |
| Calendar views (week, month) | Calendar's library reconsidered when Care needs long-range planning |
| The one-line reader (+ bar) | Only once the app is fully functional, if ever |
| Hindi read-aloud and voice | After testing with your mother |
| The person switcher | When a device is shared |
| Your friend's old data | A one-off converter outside the core, only if he wants it |
| **Hindu calendar and fasting days** | A programme of its own, much later but certain. Below. |
| Print | — |

### The Hindu calendar and fasting days

Your mother keeps fasts across the Hindu calendar, not only Ekadashi.

- **What it would do:**
  - Work out her observances from:
    - the lunar day (tithi): Ekadashi, Purnima, Amavasya, Pradosh, Sankashti Chaturthi;
    - the weekday: for example a Monday fast;
    - the solar calendar: Sankranti;
    - festivals with fasts: Navratri, Maha Shivratri, Janmashtami, Karva Chauth;

    limited to those she keeps.
  - Switch that day's slot choices to fasting foods from plans written by family (for example sabudana, kuttu, singhara, fruit, sendha namak).
  - Show "आज एकादशी" (today is Ekadashi) on her screen, with tomorrow's fast shown the evening before.
- **How it plugs in:** an observance becomes one more kind of "when" for a plan item, worked out by a pure module. The sun and moon arithmetic can come from Ayana's astronomy code.
- **What it will need:**
  - which observances she keeps;
  - her tradition and region (whether months end at new moon or full moon, which rule decides an Ekadashi);
  - her town, since a tithi is reckoned at local sunrise;
  - what she eats on each kind of fast.
- **How it is checked:** computed dates are compared with a published panchang for her region before she relies on them.

## 27. What the owner still has to supply

**For phase 2, when the time comes:**

- **Your mother:**
  - her slots and usual times;
  - the 2–4 foods she eats in each slot;
  - the precautions to build in;
  - her age, weight and conditions, if targets are to be personal;
  - whether she reads digits as 1-2-3 or १-२-३;
  - her phone's make, for the reminder method.
- **Your sister:** the exercises for your mother, each with dose, schedule or quota, slot and precautions.

**For phase 3:** your own slots, foods and targets, and the deeper nutrient discussion you mentioned.

---

## Appendix A: what exists today

Health Director at commit `b0d5269` (branch `working`). It began as **Plate Log**, written by the owner's friend.

- **What it is:** strict TypeScript 7 in `source/`, bundled by esbuild (`build/build.mjs`) into one self-contained `index.html`. Data is stored in `localStorage` under `platelog.v1`. Chart.js 4.4.1 and the Space Grotesk font come from CDNs.
- **The data:**
  ```ts
  {
    ex: { [exerciseName]: { g: muscleGroup, logs: [{ d, w /*kg*/, r, wu?: 1, rpe?, note? }] } },
    plan: { 0..6 /*Mon..Sun*/: { t: title, x: exerciseNames[] } },
    body: [{ d, bw? /*kg*/, waist?, chest?, arm? /*cm*/ }],
    unit: 'kg' | 'lb', rest: seconds, theme: 'auto' | 'light' | 'dark',
    sex?: 'm' | 'f', name?: string, ws?: { d, start, end? }
  }
  ```
- **Screens:**
  - **Today:** the stepper cockpit, repeat last set, quick text and voice log, finishing a workout with confetti, and the front/back muscle map. The weekly plan by muscle sits below.
  - **Lifts:** searchable, grouped, collapsible exercise cards with Weight, Volume and Est. 1RM charts, next-session hints, a PR banner.
  - **Body:** measurement charts; Strength Level standards for bench, squat, deadlift and overhead press; Total and DOTS; the pull-up standard.
  - **More:** insights, a clickable 12-week heatmap, name, theme, units, copy/paste backup.
  - **Overlays:** the workout bar, rest timer, log-set sheet with plate calculator, detail sheet, welcome splash.
- **Carried into `core/training` and `ui/art`:**
  - `agg`, `target`, `sug`, `streak`, `e1`, `stdAt`, `pct`, `pctG`, `dotsScore`, `formatPlates`, `parseQuickLog`, `matchQuickExercise`;
  - the strength tables, DOTS coefficients and pull-up thresholds;
  - the procedural body SVG and region maps;
  - the muscle groups and colours;
  - about 90 library exercises;
  - the quotes.
- **Known debts:**
  - every change redraws every tab;
  - charts depend on a CDN;
  - backup is copy/paste only;
  - exercises are matched by exact name;
  - font sizes are fixed in px;
  - every string is English;
  - there are no print styles.

## Appendix B: lessons from the illustration planner

The uploaded `daily_dinacharya_food_movement_planner.html` (about 2,500 lines of plain JavaScript) was an illustration only.

**Ideas kept, in the new form:**

| Planner idea | Becomes |
|---|---|
| Meal slots with several options | Slots and choices |
| "Shuffle" | "Suggest another", fixed by date |
| Kitchen notes | Notes on a plan |
| Physio notes and a safety line | Precautions on an exercise plan |
| A printable week | Later |

**Mistakes not to repeat:**

1. "Done" stored by weekday, not by date, so there was no history. Occurrence keys fix this.
2. Plans pointing at options by position in a list; deleting one moved other days onto different meals. Stable ids fix this.
3. Writes with no guard.
4. An import saved before it was checked.
5. Placeholder text saved as real data.
6. Screen state saved inside the data.
7. Hindi and English side by side on every label.

## Appendix C: reference repositories and what was read

| Repository | Commit read | Read | Still useful for |
|---|---|---|---|
| [Practice-Director](https://github.com/oneshubhamt/Practice-Director) (branch `claude/wonderful-newton-9tktim`) | `583b55b` | `README.md`, `CLAUDE.md`, `docs/PLAN.md`, `docs/RULES.md` (sections 1, 7, 12, 13, 15), `docs/DATA.md`, `docs/BUILD.md`, `docs/IMPLEMENTATION.md` (sections 3–5), `docs/ECOSYSTEM.md`, `docs/STUDY_DIRECTOR_IDEAS.md`, `design/README.md`, `design/reference/Design-system.png`, `Main.png`, `Phone-flow.png`, `Today-states.png`, `First-run.png` | Principles, the kinds of data, the rules of the code, the session routine |
| [study-director](https://github.com/oneshubhamt/study-director) (`main`) | `3dc7787` | `AGENTS.md`, `docs/architecture.md`, `docs/areas/ui.md`, `docs/areas/data-and-storage.md`, `source/core/profiles.js`, `build/stage-firebase.mjs`, `release.config.mjs` | Profiles, format numbers, storage health, the startup mirror, Firebase staging, release identity |
| [calendar](https://github.com/oneshubhamt/calendar) (`main`, `@director/calendar` 1.2.0) | `a60c31c` | `README.md`, `docs/ARCHITECTURE.md`, `docs/AYANA_INTEGRATION.md`, `src/core/types.ts`, `src/features/planning.ts`, `src/features/personal.ts`, `src/interoperability/ics.ts`, `src/integration/study-director.ts` | The repeat-rule shape; its views later, for Care |
| `my-ayana` (private, branch `funny-shannon-2`) | `c9b385d` | `README.md`, `ARCHITECTURE.md` (§1–6), `STYLE.md`, `DATA.md` (§1–7), `PARSER.md` (Parts 1–3), `HERO.md` (§1–4, §7, §12–13, §16), `prototypes/`; code `src/domain/graph/recurrence.ts`, `src/application/astronomy.ts`, `src/presentation/hero/` | Repeat rules and quotas, how SVG is drawn, astronomy for the fasting-days programme |
| Health-Director (this repo, `working`) | `b0d5269` | Appendix A | The training logic and muscle art to carry over |
