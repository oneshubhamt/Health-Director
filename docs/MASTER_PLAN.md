# Health Director: the master plan

**Status: plan only. Nothing in this document is built yet.** Written 1 Dec 2026 from a planning conversation between the owner and Claude. It folds in the owner's answers of the same day and the lessons from Ayana. It replaces the roadmap in [PLAN.md](PLAN.md). In phase 0 it is split into Practice Director-style documents (section 26), and those then become the authority.

The current code (`source/`, `build/`, `tests/`, `index.html` at commit `b0d5269`) is still the gym tracker described in [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md). Until phase 1 starts, [AGENTS.md](../AGENTS.md) describes that code correctly.

## How to use this document in a new session

1. Read this whole document, then [AGENTS.md](../AGENTS.md).
2. Clone the reference repositories read-only, outside this project, when a section points to them. Appendix C lists the commits and the files worth reading.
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
   - **Ayana is private** (`oneshubhamt/my-ayana`, branch `funny-shannon-2`). A session needs the owner's access to read it.
3. Check section 3 for what is decided and what is still open, and section 24 for what the owner still has to supply.
4. The next piece of work is **phase 0** (section 25).

## Contents

1. Who it is for
2. What the owner asked for
3. Decisions and open questions
4. How this plan was made
5. What carries over from each repository
6. Principles of the experience
7. People, profiles and presentations
8. Your mother first: the Simple presentation
9. Your friend: the Gym presentation
10. The day: slots, choices and rhythms
11. The hero: the day under the real sky
12. One line for everything: the reader
13. Food and nutrients
14. Exercises, the library and SVG art
15. Plans written by family, and how mistakes are caught
16. What the Calendar library is for
17. What is stored
18. IndexedDB and the browser's other storage
19. Where everything lives (including SVG art)
20. Charts and animation, without Chart.js
21. Look and feel
22. The shape of the code
23. Build, hosting and release
24. What the owner still has to supply
25. Phases
26. How the building is run
- Appendix A: what exists today
- Appendix B: lessons from the illustration planner
- Appendix C: reference repositories and what to read

---

## 1. Who it is for

One app, many people. Each person sees only the parts that matter to them.

| Person | Role | What matters to them |
|---|---|---|
| The owner | A doctor. Builds and runs the app. | Everything: training, food, macros and micros, planning for family |
| The owner's sister | A physiotherapist | Writing exercise plans for their mother, and seeing how they went |
| The owner's mother | Reads Hindi, plus very simple English of 3–4 words at most; struggles with technology | Food, gentle exercise, yoga, walking. **Ease of use for her is priority number one.** |
| The owner's father | — | Whatever fits; picks a presentation |
| The owner's friend | Wrote the original app (Plate Log) for gym tracking; has given permission | Gym only. **Must not be annoyed by new features.** |

The owner and the sister give guidance; the app (and Claude, while building it) points out mistakes in what they prescribe. They decide.

## 2. What the owner asked for

Collected from the conversation, in the owner's terms.

- A super app for health: workouts, gym, exercise, yoga, walking and cardio, food and meal planning.
- **Macros and micros** in food planning (protein, calcium, B12 and so on), measured against the recommended daily allowances of an authoritative source. Indicative, never forced or prescriptive: "these are good ideas".
- **Different layouts per person**, like Study Director's presentation engine. Your friend sees the gym layout; you see what matters to you; your mother sees food plus gentle exercise, yoga and cardio. Button placement can differ per presentation.
- **Your mother:** Hindi, no walls of text, very simple and intuitive. The side-by-side Hindi/English of the illustration planner looked ugly. She won't understand turning tabs on.
- **Slot planning across the day** (breakfast, lunch, snack, supper) matters more than weekly planning. Some people do plan weekly, but sticking to it is hard, so planning has to stay flexible.
- **Your sister and you prescribe** your mother's exercise and food. Claude guides and corrects. Importing a prescription comes later; for now plans are hardwired in the repo, but the repo is designed generically so it accepts later prescriptions.
- **Libraries in depth:** an exercise library and a food library. Beautiful SVG art and animation showing how each exercise is done, and which muscle groups it works. The existing muscle-map SVGs are loved; more diagrams like them are wanted. A polished, informative, useful app, not a basic one.
- **Calendar:** integrate the owner's Calendar repository; it should help with the data model and with planning.
- **Generic, extensible, well abstracted, well designed.** TypeScript and modular.
- **Functional as fast as possible.**
- Optional, but **not so optional that features become invisible**.
- Print, JSON export/import and downloads do not matter now. People will simply use it.
- The repo being public is fine; who eats or exercises what is not private.
- Existing tests, fixtures and repo rules do not bind the redesign: app development wins. Always ask the owner first.
- Learn from Practice Director (how the owner thinks; look, feel and behaviour) and Study Director (engineering decisions).
- **IndexedDB for the main database from the start.** `localStorage` is fine for avoiding a flash at startup, for recovery markers and the like.
- **Firebase hosting**, like Study Director. **No bloat.**
- Visually appealing and tasteful, nothing overdone. Streak, flame and confetti carried over as an optional setting.
- **Learn from Ayana too:** its data management, its parser (the + bar) and its hero, with its animations.

## 3. Decisions and open questions

### Decided

| Date | Decision |
|---|---|
| 1 Dec 2026 | Plan from scratch. The uploaded planner HTML was only an illustration and is set aside (its lessons are in Appendix B). No "phase 0 link" between two apps. |
| 1 Dec 2026 | One app for many people, with profiles and per-person presentations (section 7). |
| 1 Dec 2026 | Your mother's experience is the first priority. Hindi-only for her, never Hindi and English side by side. |
| 1 Dec 2026 | Your friend keeps **the same layout in the new look**. Streak flame, confetti and the PR banner become an optional **Cheer** setting (section 9). |
| 1 Dec 2026 | Practice Director's no-streaks rule is relaxed: this app is not for studying. Celebration is allowed when it is tasteful and optional. |
| 1 Dec 2026 | **Cheer defaults to Lively** (owner). Read as Lively for every presentation; the one open point is whether that includes your mother (question F). |
| 1 Dec 2026 | Nutrient sources: ICMR-NIN 2020 RDA/EAR for targets, IFCT 2017 for Indian foods, USDA FoodData Central for gaps (each licence checked before bundling). |
| 1 Dec 2026 | **Hosting on Firebase**, as Study Director does, not GitHub Pages. **A Firebase project of its own,** separate from Study Director's address. The owner creates it, keeps the credentials out of the repo, and deploys by hand. |
| 1 Dec 2026 | The single generated `index.html` is **replaced by a built, installable, offline web app**. |
| 1 Dec 2026 | **Design first:** a short Practice Director-style design pass before code. |
| 1 Dec 2026 | **IndexedDB is the main database from the start.** `localStorage` is used only for disposable things: startup mirrors so there is no flash, this-device-only choices, and the marker that notices a cleared database (section 18). |
| 1 Dec 2026 | **No Chart.js.** Charts and animation are drawn by our own small SVG kit (section 20). |
| 1 Dec 2026 | Keep **"Copy backup / Restore"** in the Gym presentation's More screen, as today, until a real backup system exists. |
| 1 Dec 2026 | **Calendar is copied into this repo at a named commit,** with `PROVENANCE.md`. |
| 1 Dec 2026 | **Learn from Ayana:** its data design (section 17), its reader (section 12) and its hero (section 11). |
| 1 Dec 2026 | Food and exercise data for your mother comes later, when the owner supplies it. Until then plans are hardwired in the repo. |

### Recommended and waiting for a yes

| | Question | Recommended |
|---|---|---|
| F | Is Cheer Lively for your mother too? Lively means confetti on finishing her day and a gentle streak of days kept. | Lively for her as well, with confetti only for a whole day kept, never for a single tap |
| G | Ayana is private and this repo is public. Should ideas only be carried over, or may some of its pure modules be copied in, publishing that code? Candidates: astronomy (sun, moon, tithi), the repeat rules, UUID ids, clocks. | Ideas by default. Copy only the astronomy module, with your OK, since it is plain mathematics. |
| H | Ayana requires the browser's new built-in `Temporal` dates. Health Director must run on your mother's phone and on Safari on iPad. | Do not require `Temporal` until those devices are confirmed to have it. Keep dates behind one module, using `Intl` and small helpers of our own (or a small polyfill), so switching later is one change. |
| I | Where the sky is (section 11) | A town picked once at setup from a small list, or the time zone's city. No GPS. |
| J | Fasting days by the lunar calendar (Ekadashi and so on), from Ayana's tithi | An optional repeat rule ("on Ekadashi"), for later |

### Settled during the design phase

- The typefaces for Latin and Devanagari (section 21), after a reading test with your mother.
- The name under the app icon on a home screen. It is one name per address, the same for everyone.
- The digits your mother reads best: 1-2-3 or १-२-३.
- The hero's final look (section 11), from a prototype.

## 4. How this plan was made

1. **First pass (plan only).** Health Director (commit `b0d5269`) and the uploaded `daily_dinacharya_food_movement_planner.html` were audited. That plan proposed optional modules inside the current app and a "phase 0 link" to the planner. The owner then said the HTML was only an illustration and asked for a plan from scratch, informed by Practice Director, Study Director and Calendar.
2. **Reading three repositories:**
   - Practice Director first: its product plan, then its design-system board and key screens, to see the look the owner wants.
   - Then its design and data rules.
   - Study Director next: its profiles, its skin and theme system (the presentation engine the owner mentioned) and its storage rules.
   - Calendar last: its data model and how other apps plug into it.

   For "Practice Director" the `Practice-Director` repo was read (its planning docs and 43 design boards), not `practice-desk`.
3. **Second pass**, written in chat, then saved as the first version of this document (commit `2dbc9d2`). It took in the owner's answers: new look and same layout for the friend, with Cheer optional; the nutrient sources; Firebase; design first; IndexedDB; where SVG art lives; no Chart.js.
4. **The owner's further answers** (all of section 3's earlier questions: yes) and the correction about `localStorage`.
5. **Reading Ayana** (`my-ayana`, branch `funny-shannon-2`, commit `c9b385d`), as the owner asked:
   - README, ARCHITECTURE and STYLE;
   - DATA.md (principles, kinds, links, values, storage, several devices);
   - PARSER.md (principles, mathematics, engineering);
   - HERO.md (why, composition, the living sky, motion, how it is built), with the prototype's reference pictures.

   This version of the document is the result.

## 5. What carries over from each repository

| Repository | What carries into Health Director |
|---|---|
| **Practice Director**: how it should feel | The app offers; the person decides, and it never nags. Things are recorded as they happen and can be fixed afterwards. One main thing and one main button per screen. Plain words, a fact first and then the choice. A missed day is stated plainly and never scolded. "Missing is never failed." Every number says what it is counted from. Calm design: one accent colour, one warm "needs attention" colour, dark and light from the same colour roles. Designed first (a design-system sheet plus boards), then built in small packages, with the docs as the authority. |
| **Practice Director**: how the code is built | `core` is pure: no screen, no storage, no clock, no randomness; the date is passed in. Screens never write to storage; they call commands, and each command writes whole or not at all. Every kind of stored thing is declared once, in one table. Nothing that can be worked out is stored. Every number lives in one `rules.ts`. Dependencies point one way, and a test checks that. |
| **Study Director** | **Profiles:** a list of people on the device, each person's data kept separate. **Presentation:** a theme picks the colour roles and a skin picks how they look, so the same app can look different per person. Fonts and libraries live in the repo with their licences, not loaded from a CDN. Data a version can't read is left untouched. Contrast is checked in every theme. Tests match what is at stake. Firebase staging, with one file as the source of release identity. "Clean, lean, reliable." |
| **Calendar** | A general-purpose calendar library: repeat rules, week/month/year views, deadlines, planned against actual, and calendar-file export. Its key rule, from its Ayana design: the calendar **never keeps its own copy** of the app's data. It shows the app's plans and sends every change back to the app. |
| **Ayana**: data | A web of a few kinds in four IndexedDB stores (records, links, events, settings). Links are small optional records with a short fixed list of roles, and **a link is never required**. **Intents** (what you mean to do), told apart by optional facets: when, repeats (a **schedule** or a **quota**), end, reminder. **Moments** (what happened), each kept *from* an intent. Values defined once, with whole-number amounts. One write path, with undo as a new checked action. Ids that sort by time, plus ids derived from meaning. Settings in three tiers. A safety net of local snapshots. |
| **Ayana**: the reader | One line for anything, read on the device. It shows what it understood before saving, offers a second reading ("or") when two are close, and every save can be undone. One pure, deterministic function, which can say why it read a line as it did. **Grammar, not word lists:** the line's structure decides what kind of thing it is; foods and exercises never do, but are matched against the library by spelling and sound. Tolerant of headline-style notes, slips and dictation. Learns from corrections only if you switch that on. Measured against labelled lines. |
| **Ayana**: the hero | One living picture at the top: the real sky over the place, now. True before beautiful; asks nothing of anyone; explainable, not random; quiet; vector, never images. Layered, it arrives in beats and comes to rest together. It folds into a slim card as you scroll. Reduced motion shows the true still frame. A simpler sky is a choice in settings. **The sky is alive; everything else is still.** |

## 6. Principles of the experience

Adapted from Practice Director's principles and Ayana's style, with the owner's relaxation for warmth and celebration.

1. **The app offers; the person decides.** Plans written by family are suggestions with reasons. Nothing is forced.
2. **Recorded as it happens, fixable afterwards.** One tap marks something done. Any record can be corrected later, and every change can be undone.
3. **Tap, don't type; type, don't fill in forms** (Ayana). One meaningful tap for the common thing, one line for anything new (section 12). A form is the last resort.
4. **Nothing to set up before the first use.** Whoever sets the app up for someone else carries the setup.
5. **One main thing and one main button per screen.** Detail is one tap away.
6. **Plain words.** A fact first, then the choice. No jargon on any main screen. No exclamation marks, no filler.
7. **No guilt.** "Not today" instead of "missed". A broken streak is simply not shown; it is never announced as a loss. Missing data is never counted as failure.
8. **Honest numbers.** Every number says what it is counted from ("about 48 g of 55 g · 3 of 4 meals counted"). Nutrient numbers are indicative, with their source.
9. **Each person sees their own app.** Features appear because of who the person is, not because they found a switch.
10. **Instant, then true** (Ayana). A tap shows in the same frame and is saved behind it; the screen then settles to what was stored.
11. **Motion explains, never decorates.** The hero (section 11) and the exercise figures (section 14) are the only things that move untouched, because each shows something true. Everything else moves only to show what changed.
12. **Beautiful and tasteful.** More warmth and colour than Practice Director: the living sky, illustrations, the muscle map, food icons, gentle motion, optional celebration. Nothing overdone.
13. **Works offline, everywhere, on phone and laptop.**

## 7. People, profiles and presentations

### Profiles (from Study Director)

- One device holds a list of profiles, and each profile's data is kept apart (its own IndexedDB databases, section 18).
- A profile id (`prof_<name>_<time>_<random>`) is made once and never changes with the name. Names need not be unique. There are no accounts and no passwords; this is not a privacy lock.
- A "Who's using?" screen appears only when a device holds more than one profile. The normal case is one phone per person.
- Switching profile reloads the app into that profile.

### Presentations

Each profile picks a **presentation**. A presentation is plain data, not code. It sets which screens appear and in what order, what Today shows, which hero leads, the language, the text size, the look, the Cheer level, and how many numbers to show.

| Presentation | For | What they see |
|---|---|---|
| **Gym** | your friend | **The same layout as today's Health Director, in the new look**: the Today stepper, muscle map, weekly plan, Lifts, Body, More. The body figure leads Today as its hero (section 11). Nothing new appears unless he chooses it. Cheer: Lively (his flame, confetti and PR banner). |
| **Everything** | you | The day hero, then Today (meal slots, the workout and a nutrient summary), the one-line reader, Food, Training, Body, Plan (calendar), More |
| **Simple · सरल** | your mother | Hindi, very large text, the day hero, then one scrolling day of big cards. No tab bar, no numbers, no settings in sight. |
| **Care** | your sister, and you as doctor | The people you plan for, the exercise library, a plan builder, and how the plans went |

Your father picks whichever fits. These are starting points, not locks: a profile stores its preset plus any changes.

```ts
type PresentationId = 'gym' | 'everything' | 'simple' | 'care';

interface Presentation {
  id: PresentationId;
  lang: 'en' | 'hi';
  scale: number;                 // text and touch size; Simple is the largest
  skin: SkinId;                  // how the colour roles look
  theme: 'auto' | 'light' | 'dark';
  hero: 'day' | 'body' | 'none'; // section 11
  sky: 'living' | 'simple';      // the hero's look
  places: PlaceId[];             // tab bar order; [] means no tab bar (Simple)
  today: SectionId[];            // what Today shows, in order
  numbers: 'none' | 'simple' | 'full';
  cheer: 'off' | 'gentle' | 'lively';
  input: { stepper: boolean; reader: boolean; voice: boolean };
}
```

**Screens ("places") and Today sections are registered once.** Each declares what data it needs, and a presentation only lists them by id. Adding a new screen means registering it, then naming it in the presentations that should show it. This is what lets button placement differ per person without branching code.

| Places (initial) | Today sections (initial) |
|---|---|
| today, lifts/training, body, food, plan, library, people (Care), more | workout cockpit (stepper), the reader, muscle map, weekly training plan, slot cards, nutrient summary, week strip, pain check, notes from family |

### Nobody turns features on

- **First run:**
  1. Two big buttons, **हिंदी** and **English**.
  2. "Who is this for?", with the presentations as picture cards.
- **"Set up for someone else":** you pick Simple, choose her plan, set her town for the sky, add her reminders and hand her the phone.
- **The family door:** in the Simple presentation, settings sit behind a small "For family" door at the very bottom (for example, behind a long press), so she can't change things by accident.
- Anyone can be moved to another presentation, or have one place added, from settings. No feature is buried behind a toggle that the person it serves would need to find.

## 8. Your mother first: the Simple presentation

Her screen opens with the day hero (section 11): the sky over her town now, with her day's slots as marks across it. Below it, her day is a list of cards in time order. Each card has a picture, a short name and one big button:

```
[ the sky now · her day's slots as marks on a bow · "मंगलवार · सुबह 8:10" ]

☀️ नाश्ता · 8 बजे
   [picture] मूंग चीला, दही
   [ ✓ खा लिया ]        कुछ और खाया

🚶 सुबह की सैर · 15 मिनट
   [moving figure]
   [ ✓ हो गया ]         आज नहीं

🍲 दोपहर का खाना · 1 बजे …
```

- **Words:**
  - At most 3–4 words per label.
  - Hindi only, never side by side with English.
  - Everyday spoken Hindi: words she would say aloud, not formal or Sanskritised ones.
  - Nothing like "missed": she sees "आज नहीं" (not today).

  These rules are checked in code: a Simple-presentation label over the word limit, or a missing Hindi translation, fails the test run.
- **"कुछ और खाया" (ate something else):** opens 3–4 pictures from her plan, plus "something else".
- **Pain check:** after an exercise, an optional "दर्द?" (pain?) with three faces. This is what your sister most needs to know.
- **Sizes:** very large text and buttons. The main button is at least 56–64 px tall, with generous spacing, high contrast and one action per card.
- **No numbers** unless the family turns them on.
- **Dates and times** in Hindi through the browser's own formatting (`hi-IN`), for example "मंगलवार, 2 दिसंबर" and "8 बजे". Digits follow her preference (section 3).
- **Cheer:** Lively by default (question F): a tick pops and a kind word appears on each tap, and confetti only when the whole day is kept.
- **Reminders:** a web app can't ring while it is closed. Following Practice Director's approach, the app writes repeating events into her phone's own calendar so the phone rings at 8 for breakfast.
  - An iPhone imports a calendar file with repeating events.
  - On Android, Google Calendar's app does not open calendar files directly, so the app offers an "Add to Google Calendar" link per slot instead, or a file for calendars that import (such as Samsung's). Failing both, phone alarms can be set by hand.
  - This is checked on her actual phone in phase 2. Push notifications through Firebase would need server code, which goes against the no-server principle; it is left out unless reminders fail her.
- **Read-aloud in Hindi** (the browser's speech, `hi-IN`) could help a lot later. **Speaking a line in Hindi** ("दो रोटी और दाल खाई", "I ate two rotis and dal") into the reader (section 12) is a later possibility too. Both are tried only after testing with her.
- **Done means she used it:** this phase is not finished until she has used it with nobody helping.

## 9. Your friend: the Gym presentation

- **Same layout, new look:** the same screens, in the same order, with the same controls in the same places and the same flows, redrawn in the new design system. That covers:
  - the Today stepper, quick and voice log, repeat last set, finishing a workout;
  - the muscle map, now Today's hero (section 11);
  - the weekly plan by muscle;
  - Lifts cards and their charts;
  - Body measurements, strength standards, DOTS and the pull-up standard;
  - More: insights, the 12-week heatmap, settings, Copy backup / Restore;
  - the rest timer, plate calculator and welcome splash.
- **His quick log keeps its grammar** ("bench 60 x 8", "squat 100x5x3"). The new reader (section 12) takes it over only once it reads his lines at least as well, as measured on a test set of them.
- **Cheer setting**, per profile:

  | Level | What it does |
  |---|---|
  | Off | No celebration |
  | Gentle | A tick pops, a kind line |
  | Lively | Adds the streak flame (weeks trained), confetti on finishing a workout, the gold PR banner |

  Celebration only marks real moments (a workout finished, a personal record, a whole day kept), never opening the app. A streak that ends simply stops showing.
- **The phase 1 gate for him:** a checklist of every current action, each proven by a browser journey test, plus side-by-side screenshots against the new boards. It is not pixel identity with the old look, since the look changes.
- **Bringing his data across.** Browsers keep storage per web address. The new app on its Firebase address **cannot see** data the old `index.html` saved under `platelog.v1`. So:
  1. In the old app, More → Backup → **Copy backup**.
  2. In the new app, **"Bring in old Health Director / Plate Log data"**: paste, see what was found, confirm.
  3. It is imported into his profile: exercises and logs become library references and moments; the weekly plan becomes intents; body entries become moments; unit, rest, theme, name and sex become settings.
  4. The old copy is never touched. This is tested with demo data and with a real export.

## 10. The day: slots, choices and rhythms

- **Slots:** wake-up, breakfast, mid-morning, lunch, evening snack, dinner, bedtime, plus movement slots such as a morning walk or evening yoga. Each person has their own slots and times. A slot is a meal, movement or other (for example, water, if wanted).
- **Flexibility comes three ways:**
  - **Choices:** each slot holds **2–4 acceptable choices**, not one fixed meal or exercise. Today suggests one choice, rotated by date (fixed, not random, so every device agrees) and offers the others. "Suggest another" moves to the next choice.
  - **Quotas** (from Ayana): a rhythm can be "3 times a week, whenever suits" or "8 glasses a day" instead of fixed days. Progress is what was kept in the current span, and nothing is "missed" on a particular day.
  - **Weekly plans are optional,** on top of slots: a fixed day (say, a fasting day) or a rotation.
- **Intents and moments** (Ayana's model, in this app's words):
  - Everything a person means to do is one kind, an **intent**: a planned meal slot, an exercise from a prescription, a walk, a supplement, a to-do. It is told apart by optional facets:

    | Facet | What it sets |
    |---|---|
    | when | a day, a time, or a slot |
    | repeats | a **schedule** (every day, on chosen weekdays, at given times, for N weeks) or a **quota** (N times per day, week or month) |
    | end | an action to do, or a state to reach |
    | reminder | a reminder |

    Facets combine. Nothing is converted from one kind to another.
  - What happened is a **moment** *from* that intent: ate, did, skipped, with how much, pain, a note. What is due, kept, or "not today" is worked out from the rule and its moments, never stored.
  - **Each occurrence has a fixed identity** made from the intent and its nominal day and time. Moving today's walk to the evening keeps it the same occurrence.
- **Training is a slot too,** so your friend's Today is still the workout cockpit.
- **The day runs from 04:00 to 04:00** (as in Practice Director and Study Director), so a late dinner counts on the right day. The time zone is a setting, filled in from the device.

## 11. The hero: the day under the real sky

Ayana's hero is "the heart": the part people love. Health Director's Today gets one living picture too. It follows Ayana's principles (`HERO.md` §1):

- **True before beautiful.**
- **Automatic:** it asks nothing of anyone.
- **Explainable, not random:** small free choices, like the shape of a cloud, are seeded from the profile and the day, so a day always looks like itself.
- **Quiet:** never a gimmick.
- **Vector, never images.**

### The day hero (Simple and Everything)

- **The sky over her town, now:** its colour from the sun's real height, the sun and moon at their true places, the moon's true phase.
- **A bow across the sky** from wake-up (left) to bedtime (right). It is the day, not the sun's path; the sun and moon move freely above it.
  - Each slot is a mark on the bow at its time: a meal mark, a movement mark.
  - A mark fills when that slot is kept.
  - A small dot is "now".
- **Why this suits your mother:** breakfast sits near sunrise and dinner after sunset, so the sky itself tells her where in the day she is, without reading a clock.
- **Words on the land:** "मंगलवार · सुबह 8:10" and the next slot's name, always on a calm ground, checked for contrast at every hour.
- **Tapping:**
  - a mark opens that slot's card;
  - the sun opens sunrise and sunset ("सूर्योदय 6:42");
  - the moon opens its phase. With Ayana's tithi (question J), the moon card can also say "आज एकादशी" (today is Ekadashi).

### The body hero (Gym)

The muscle figure he already has, promoted to hero:

- this week's volume glows in the muscle-group colours, with a slow breath;
- tapping a muscle opens it, as today.

### How it behaves (Ayana's `HERO.md` §12–13 and §16)

- **Arrival in beats:** the sky and land at once; the words and the bow on the first beat; night and clouds on the second. Everything comes to rest together at about 720 ms. Nothing waits on it: taps work from the first frame.
- **Live:** recomputed once a minute and phased by the clock, so nothing ever jumps. Out of sight, it stops and costs nothing.
- **Scrolling** folds it into a slim card that keeps its shape: the sky's colour, a small true sun or moon, the day.
- **Reduced motion:** the true still frame.
- **Dark mode keeps the truth:** a 9 am sky is bright even in dark mode, slightly softened.
- **Two looks, as a setting:** *Simple sky* (a gradient by the sun's height, the bow and its marks) and *Living sky* (adds clouds, stars, the land, a city's glow).
- **Performance:** moving parts sit on layers of their own, so a moving hero costs the same as a still one. Measured, not assumed.

### Where the sky is

No GPS. A town is picked once at setup from a small list, or the time zone's city is used, with the sky's times marked as approximate (question I).

### Astronomy

A pure module: the sun (NOAA formulas), the moon (Meeus), rise and set, the tithi. Ayana's own module is 328 lines with no dependencies; it is ported with the owner's OK or rewritten (question G).

### Building it

Prototype first, as Ayana did: a standalone `prototypes/hero.html`, with reference pictures at fixed instants (sunrise, noon, golden hour, night, a full moon, all slots kept). Then the app's hero follows the prototype.

| Phase | Hero work |
|---|---|
| 1 | The body hero |
| 2 | The Simple sky, for your mother |
| 7 | The Living sky |

## 12. One line for everything: the reader

Ayana's + bar, in this app's terms.

### What it reads

| Kind | Examples |
|---|---|
| Meal | "2 roti dal for lunch", "had poha", "दो रोटी और दाल" |
| Set | "bench 60 x 8 x3" (today's quick-log grammar is kept) |
| Activity | "walk 30 min", "yoga 20m", "ran 5 km in 28 min" |
| Body | "weight 72.4", "waist 84" |
| Pain | "knee pain 2" |
| Water | "3 glasses water" |
| A change to what is there | "ate lunch", "skip dinner", "move walk to evening", "done yoga" |
| A question, answered without saving anything | "protein today", "what's for dinner", "what's left today" |
| A jump | "open food" |

### How it behaves

- It **shows what it understood before saving**, and one tap changes it.
- A close second reading waits beneath the guess as the **"or"**. When it is unsure, the preview asks rather than states ("Meal?").
- Several matching records are listed to pick from, never chosen silently. Every save can be undone.
- It is **one pure, deterministic function:** `read(line, context, index) → { guess, alternative?, picks?, why }`. The preview and Enter use the same reading, and `why` says how it was read.

### Grammar, not word lists (Ayana's `PARSER.md` Part 1)

- **Small closed word classes are listed, because listing them is the grammar:**
  - English grammar words;
  - common Hinglish words (*aur*, *khaya*, *piya*, *kiya*, *ke saath*);
  - Hindi words (और, खाया, पिया, किया, के साथ);
  - the app's own words: slots, units, numbers written as words.
- **Foods and exercises never decide what kind a line is.** They are matched against the food and exercise library and the person's own records through an index:
  - **by spelling**, through typing slips;
  - **by sound**, with a phonetic key that follows Indian spelling, so "daal" is "dal" and "chaval" is "chawal".

  Matching by meaning (word vectors; Ayana's are 482 KB) is added only if measurement shows it is worth the size.
- **Numbers are read by their form and unit:** g, kg, katori, a count of roti, km, min, ×reps.
- **Tolerant:** headline-style notes, slips, run-on dictation and fillers are read at a small cost, never refused.

### The engine

Ayana's lattice design, scaled to this app's few kinds:

1. Scanners find the pieces of the line.
2. Frames for each kind score how well the pieces fit, as costs.
3. The cheapest reading becomes the guess, and the runner-up the "or".
4. Entropy over the readings decides whether to offer the "or" or to ask.

The costs start hand-set, and are later fitted to labelled lines.

### Proven, not assumed

- A labelled test set of lines in English, Hinglish and Hindi.
- The reader must never be worse than today's `parseQuickLog` on the lines that read well today.
- The hardest lines (highest entropy) are listed, as the place to improve next.

### Learning from corrections

Off unless switched on, as in Ayana. A corrected line is remembered **by its shape** (numbers and days aside), and the next line of that shape reads as corrected. Settings shows what was learned; any of it can be let go, or all of it forgotten.

### Where it appears

| Where | How |
|---|---|
| Everything presentation | Today's line |
| Gym presentation | Replaces his quick log once measured at least as good |
| Simple presentation | No typing. Possibly her voice later (section 8). |

The reader comes in **phase 3**.

## 13. Food and nutrients (indicative, never prescriptive)

- **Sources** (each licence checked before any of its data is bundled; every number on screen names its source):

  | Use | Source |
  |---|---|
  | Targets | ICMR-NIN 2020 RDA/EAR, the Indian reference |
  | Indian foods | IFCT 2017 (Indian Food Composition Tables, NIN) |
  | Gaps | USDA FoodData Central (public domain) |

- **A food in the library** has:
  - names in English and Hindi, plus other names and spellings ("dal", "daal", "दाल"), which the reader matches;
  - a category and tags (vegetarian, dairy and so on);
  - nutrients per 100 g;
  - home measures such as कटोरी (bowl), roti, गिलास (glass) and चम्मच (spoon), each converted to grams;
  - its source.

  First nutrients: energy, protein, carbohydrate, fat, fibre, calcium, iron, zinc, magnesium, vitamin B12, folate, vitamin D, vitamin A, vitamin C, sodium, potassium.
- **Exact arithmetic** (from Ayana's whole-number money): amounts are kept as whole numbers of their unit (mg, µg, g, kcal), so totals never drift.
- **Dishes** are built from ingredients in grams. Their totals are worked out, never stored.
- **Supplements** (for example, a B12 tablet) are library items too, so the doctor can plan them into a slot.
- **Targets** come from the profile's optional age, sex, weight and activity, looked up in the ICMR-NIN tables. The doctor can override any target. With missing details the app either shows nothing or uses the general adult reference and says so.
- **Honest totals:** for example, "Protein about 48 of 55 g · 3 of 4 meals counted". A food with no data counts as unknown, not zero. Ranges are shown, not pass/fail, and there is no red.
- **Who sees numbers:**

  | Presentation | Numbers shown |
  |---|---|
  | Simple (your mother) | None by default |
  | Everything (you) | Full macros and micros |
  | Care | Weekly averages against RDA |

- **The library grows from use:** first the foods in her plan and yours (about 60–100), then more as they are needed.

## 14. Exercises, the library and SVG art

### One library

Today's gym lifts (about 90 built in) plus walking, yoga, physio movements and breathing. Each exercise has:

- names in Hindi and English, other names and spellings, and short steps in both languages;
- its kind: strength, cardio, yoga, mobility, balance, stretch or breathing;
- the muscles worked, primary and secondary, on the existing 12 muscle groups and the muscle map;
- equipment, and position (chair, floor or standing);
- how it is dosed: reps × sets, time, or distance;
- precaution tags (for example knee load or back load) and its art id.

### A plan your sister writes

For each exercise: the dose, which days (a schedule or a quota, section 10), which slot, start and end dates, progression notes, and who wrote it. For now these plans are data files in the repo. Later the same files can be imported or sent to the phone.

### Moments and the pain check

Done, partly or not today, with the optional pain faces (section 8).

### SVG art and animation

These follow the hero's principles (section 11): vector, layered, explainable, and calm under reduced motion.

- **A figure with joints.** The current procedural body SVG becomes a figure with joints (neck, shoulders, elbows, wrists, spine, hips, knees, ankles), drawn in the same style, in front and side views, with props (chair, mat, dumbbell).
- **Poses are numbers.** A pose is a set of joint angles. An animation is 2–5 poses with timings (down 2 s, hold 1 s, up 2 s), smoothly blended. Art is written as numbers, not drawn by hand, so it scales to hundreds of exercises, and Claude can draft poses.
- **The muscles worked glow** on the same figure, in the muscle-group colours the app already uses.
- **Reduced motion:** the key poses are shown side by side as still frames.
- **A pose bench** (a development-only page for adjusting angles by eye) can come later.
- **Timing:** this comes in phase 4, but the data model leaves room for it from day one.

## 15. Plans written by family, and how mistakes are caught

- **Now:** plans are typed data files in the repo (`content/plans/<id>.ts`), checked by tests. They are assigned to a profile when it is set up, where they become intents.
- **Later:**
  - A plan travels as a file (share sheet, chat app or QR code) and is imported after its contents are shown.
  - How it went travels back as a week summary file, or through sync (section 25).
- **Checks in code** run over a plan and the profile it is for. They warn and never block, and are shown in Everything and Care, never in Simple. They flag:
  - nutrients below RDA on most days of the rotation;
  - anything over a safe upper limit, such as sodium;
  - protein per kilogram, and B12 and calcium sources for a vegetarian;
  - an exercise whose precaution tags conflict with the profile's conditions;
  - odd doses, or progression that jumps too fast;
  - missing Hindi names, and foods with no nutrient data.
- **Claude's review:** every hardwired plan is reviewed against its sources in the pull request that adds it, with the sources cited.

## 16. What the Calendar library is for

| Use | Who sees it |
|---|---|
| Expanding schedules ("walk daily", "strength Mon/Wed/Fri for 6 weeks") into the days they fall on | Nobody sees the calendar; it works behind Today |
| Week and month planner: move a meal choice or a session to another day | You, your sister (Plan) |
| Planned against done, over weeks | You, your sister |
| Reminder events written into a phone's own calendar | Your mother (you set it up) |

- She never sees a calendar grid.
- **Health Director owns all the data. The calendar only shows it and sends every change back** through Health Director's commands, as in Calendar's Ayana design.
- **Repeat rules, decided once in phase 0's DATA.md:**
  - Schedules use Calendar's repeat engine (RFC 5545-style, DST-safe).
  - Quotas are this app's own, as in Ayana; Calendar has no quotas.
  - Occurrence identity follows Ayana: the intent plus its nominal day and time.
- **How it is taken in:** copied into `vendor/calendar/` at a named commit (`a60c31c` was read; the copy is taken when phase 5 starts), with `PROVENANCE.md`.
  - Only the parts needed are used: the repeat engine from `core`, the `view`, `features/planning` and the calendar-file export from `interoperability`.
  - The repeat engine is used by `core` without any screen code.
  - The calendar view loads only when the Plan screen opens.
  - Its look is set through its theme bridge (`CalendarUiTheme`) from our colour roles.

## 17. What is stored

Every piece of data is one of five kinds (from Practice Director's data design), held in Ayana's shape.

| Kind | Examples | How it's kept |
|---|---|---|
| **Library** | foods, dishes, supplements, exercises, RDA tables, strength standards, plans written by family, art, the town list for the sky | Versioned files in the repo, shipped with the app; not part of anyone's personal data |
| **Records** | slots and their times, intents (planned meals, exercises, rhythms, to-dos), own foods and exercises, targets the doctor sets, notes from family, people you plan for (Care) | Replaced in place |
| **Moments** | ate (from which intent, what, how much), set logged, activity done, pain, body measurement, workout started or finished | Records too, written once and corrected in place |
| **Files** (later) | a photo of her actual thali, a custom dish | Stored once each, named by a fingerprint of the content |
| **Worked out** | what is due, kept or "not today"; nutrient totals; how closely plans were followed; personal records; streaks; muscle volume; suggestions; Today itself; the sky | **Never stored**; worked out again whenever its inputs change |

### The shape (Ayana's `DATA.md` §2–§5, scaled to this app)

- **A few kinds, one schema module.** Every kind (slot, intent, moment, own food, own exercise, target, note, person, file) is declared once, with:
  - its fields;
  - a versioned codec that checks and bounds every record on every read and write;
  - its states and the moves allowed between them (for example a workout: started → finished).

  New kinds and roles are lines in that module, never a new store.
- **"One way to write each thing."** A moment does not repeat a food's name as free text: it points at the food in the library or at the person's own food. The reader finds or creates the right record (section 12).
- **Links are small optional records:** from, role, to. They use a short fixed list of roles, each allowing one or many, which the key enforces (for one: `[from, role]`; for many: `[from, role, to]`).

  | Role | Example |
  |---|---|
  | **from** | a moment *from* the intent it kept |
  | **for** | an intent *for* a person, in Care |
  | **by** | a plan *by* its author |
  | **with** | a walk *with* someone |
  | **about** | a note *about* a food or exercise |
  | **mentions** | a note *mentions* anything |
  | **shows** | a file *shows* anything |
  | **in** | a group *in* a larger group |

  **A link is never required.** Deleting one end removes only the link, never the other record.
- **Values, each defined once with its codec:**

  | Value | Kept as |
  |---|---|
  | Day | a calendar date |
  | Clock time | the local time and its time zone |
  | Instant | milliseconds since 1970, and the zone at the time |
  | Duration | seconds or days |
  | Quantity | a whole number of its unit (g, mg, µg, ml, kcal, s, m), plus a home measure and count where written that way |
  | Count | a whole number |
  | Weight | lifted and body weight in **whole grams** |
  | Text | `{ en, hi? }` |
  | State | one of its kind's states |

- **Library references are values on a record,** not links (Ayana: "one reference is part of a record"). They use the library item's stable id; library ids never change once shipped.
- **Missing is stored as missing,** never as zero.
- **Every record and event carries a format number.** Data in a format this version can't read is left untouched and never overwritten (Study Director's rule).

```ts
type Text   = { en: string; hi?: string };
type Slot   = { id: string; name: Text; time?: string; kind: 'meal' | 'move' | 'other' };
type Choice = { ref: string; amount: Quantity };   // a food, dish, supplement or exercise from the library
type Repeat =
  | { type: 'schedule'; frequency: 'day' | 'week' | 'month'; interval: number;
      weekdays?: number[]; times?: string[]; count?: number; until?: string; except?: Nominal[] }
  | { type: 'quota'; per: 'day' | 'week' | 'month'; target?: number; until?: string };
type Intent = { slot?: string; choices: Choice[]; repeat?: Repeat; from?: string; to?: string;
                reminder?: Reminder; note?: Text };                         // its author is a `by` link
type Moment = { at: Instant; nominal?: Nominal; what?: string | Text; amount?: Quantity;
                state: 'done' | 'partly' | 'not-today'; pain?: 0 | 1 | 2 }; // `from` link to its intent
```

## 18. IndexedDB and the browser's other storage

**IndexedDB is the main database from the start.** Everything a person writes lives there. `localStorage` holds only disposable or device-only things, never the truth.

### Databases

| Database | Stores | Holds |
|---|---|---|
| `health-director` (one per device) | `profiles`, `device` | The list of profiles, the active profile, the device id |
| `health-director~<profile scope>` (one per profile) | `records` | Every record of every kind. Key: id. Indexes: kind; kind and day |
| | `links` | Every link, keyed as in section 17. Index: target and role |
| | `events` | Each change, with before and after, for undo. Tombstones. Later, opt-in reader evidence. Key: a time-ordered id |
| | `settings` | Settings that travel with the person, one entry each: presentation, language, scale, theme, Cheer, town, time zone, and so on |
| | `files` (later) | Blobs named by fingerprint |
| | `meta` | This device only: the database format, import markers |
| `health-director-checkpoints~<profile scope>` | `snapshots` | **The safety net** (Ayana): up to 12 whole copies of the profile's stores, taken at idle moments when something changed. Changes within an hour refresh the newest. Restoring one first saves the present, so the restore can be undone. A restore of the main database can never erase them. |

### Ids

- UUID version 7 (unique anywhere, and sorted by time).
- A record that is unique by its meaning gets a UUID version 5 made from that meaning, so two devices make the same id. Examples: one occurrence of a repeating intent; a setting.

### The one write path (Ayana's `DATA.md` §6.3)

- Screens never touch the database; only the storage layer in `data/` does.
- A command reads, decides and writes in **one transaction**, which lands whole or not at all:
  1. every record is checked by its codec, and every state move against its before-state;
  2. the links are checked: their kinds, how many each role allows, no loops through *in*;
  3. a deletion removes what the record owns and every link touching it;
  4. the change is stamped and appended to `events`;
  5. after the commit, other tabs are told what changed, so their caches drop only what that change touched.
- **Undo** is a new checked action. It refuses to overwrite a later change to the same record.
- **Tabs:** Web Locks serialise write actions across tabs, as in Ayana, so two tabs never interleave half an action. Both tabs keep working, and `BroadcastChannel` tells each about the other's writes.
- **Ready for sync later:** each record carries a change stamp and a revision from the start, so merging two devices later needs no reshaping. The merge rules themselves (Ayana `DATA.md` §7; Study Director's checkpoint handoff) come with sync.

### Settings in three tiers (Ayana and Study Director)

| Tier | Where | What |
|---|---|---|
| **Settings that travel** | IndexedDB `settings` | The truth |
| **Startup mirrors** | `localStorage` | A disposable copy of what the first paint needs (theme, skin, text scale, language, presentation, active profile), so there is **no flash** at startup. It is repaired from IndexedDB once loaded, and a test fails if a mirror is ever read as the real value. |
| **This device only** | `localStorage` | Hints already seen, permissions already asked, when this device last saved a backup |

### Noticing a cleared database (Study Director's storage health)

- A small marker in `localStorage` records when data was last saved here.
- If the browser later empties the IndexedDB database but leaves `localStorage`, the next start sees the mismatch. It says so plainly and offers to restore from the newest checkpoint.
- **Honest limits:**
  - If the browser clears the whole site, the checkpoints go too, and nothing on the device remembers there was data. Only a backup file, or sync later, protects against that.
  - Checkpoints protect against mistakes and bad writes, not a full clear.

### Other storage rules

- **Persistent storage:** the app asks the browser to keep its data (`navigator.storage.persist()`) at the first real save. If that is refused, one plain line explains it. This matters most for your mother's phone.
- **Every place data lives is listed once** in one registry (Ayana `DATA.md` §6.7). A test fails if any store, key or folder is used without being listed.
- **Budgets** apply to the whole design: see section 26.

## 19. Where everything lives (including SVG art)

| What | Where | Why |
|---|---|---|
| App code and styles | Built files on Firebase, cached by the service worker | Works offline |
| Fonts | `woff2` files in the repo with their OFL licences, served by us | No CDN; Devanagari renders the same everywhere |
| Library content: foods, exercises, RDA tables, standards, plans written by family, the town list for the sky | `content/` in the repo as typed TypeScript or JSON, validated by tests, built into separate files loaded per screen, cached offline | Versioned with the app, reviewed in pull requests; not personal data |
| **SVG art: the figure (its joints and drawing code), the muscle shapes, the hero's drawing** | `source/ui/art/` and `source/ui/hero/` | Small code; recoloured by the theme; drawn live from numbers |
| **SVG art: pose data per exercise, food and slot icons** | `content/art/poses/` and `content/art/icons/` (simple SVGs in the design system's style) | Numbers and small files, loaded with the screen that needs them |
| The sky | Worked out in memory, every minute, from the town, the time and the astronomy module | Never stored |
| Personal data | IndexedDB per profile (section 18) | Decided |
| Safety-net snapshots | IndexedDB checkpoint database per profile | Survives a bad restore |
| Startup mirrors, device-only choices, the storage-health marker | `localStorage` (section 18) | Disposable; no flash at startup |
| Personal photos (later) | IndexedDB `files` store, by fingerprint | Personal data stays on the device |
| Nothing | CDNs | Offline use and robustness |

Library art is part of the app, not part of anyone's data, so it never goes into IndexedDB. Figures and the hero are drawn at run time from numbers. If that is ever slow on her phone, the same data can be drawn into static SVG files at build time, with no change to the content.

## 20. Charts and animation, without Chart.js

**Why Chart.js is there today:** your friend's Lifts cards (Weight, Volume and Est. 1RM lines) and the Body chart. It is loaded from cdnjs, version 4.4.1: 200,807 bytes, about 69 KB compressed (measured 1 Dec 2026). With no network the charts simply vanish. It is typed by hand in `source/types.ts`.

**Decision: drop it.** What the app needs is small and specific:

| Chart | Where |
|---|---|
| Line with a soft fill | Lift progress, body weight |
| Bars | Volume, a week of activity |
| Sparkline | A mini trend on collapsed lift cards (an old backlog item) |
| Ring or band | Nutrient against target, shown as a range |
| Heatmap | The 12-week calendar (already our own) |
| Strength-standard bars | Body (already our own CSS) |
| Week strip | Today and Plan |

- **A small SVG chart kit** in `source/ui/kit/charts/` covers all of these in a few hundred lines.
- **What it gains:**
  - works offline;
  - about 69 KB lighter;
  - drawn in the design system's colours and type;
  - animated with CSS (a line draws in, bars grow, a ring fills; all of it off under reduced motion);
  - accessible: every chart has a one-sentence summary and its numbers on request;
  - tap a point to see its value.
- **Not dogmatic:** if a later need outgrows the kit (thousands of points, pinch-zoom), a small charting library can be added with the owner's agreement, kept in the repo, not on a CDN.
- **Animation:** our own. CSS transitions and keyframes, the browser's Web Animations API, and SVG transforms for the exercise figures and the hero. No animation library. One easing curve and a few named durations, as motion tokens. The hero's beat (about 120 ms, coming to rest at about 720 ms) is one of them.

## 21. Look and feel

- **Structure:** Practice Director's calm structure (one hero per screen, generous spacing, one accent, one warm "needs attention" colour), with more warmth: the living sky, illustrations, the muscle map, food icons, gentle motion, optional celebration. Nothing overdone.
- **From Ayana's style:** "beautiful, minimal, soulful, purposeful".
  - Calm by default, detail on demand.
  - Every element earns its place.
  - Captions can be set like a book's (a serif eyebrow and title on the hero), if the design phase likes it.
- **Theme and skin (from Study Director):**
  - A **theme** (dark or light) picks the semantic colour roles.
  - A **skin** picks how those roles look.
  - Skins are scoped by `data-presentation`, never by theme alone, so a presentation can carry its own skin.
  - Every text role meets WCAG AA contrast in every skin and theme pair, and on the hero at every hour of the day.
- **Category colours:** the existing muscle-group colours stay. Food and movement get their own small palettes.
- **Type:**
  - Latin and Devanagari must sit well together, with tabular figures for numbers and nothing below 12 px.
  - Candidates for the design phase: Inter with Noto Sans Devanagari, or one family that covers both scripts, such as Mukta or Hind (both OFL).
  - The choice is made after a reading test with your mother.
- **Sizes:** text size scales with the presentation. Simple is the largest: base text around 20–22 px, main buttons 56–64 px tall. Touch targets are at least 44 px elsewhere.
- **Motion:** says where you came from or what just changed. Only the hero and exercise figures move untouched (section 6). All of it is off when the device asks for reduced motion.
- **Words:** sentence case, a fact first and then the choice, never a scolding. English for the others, everyday Hindi for your mother.
- **Phone first, laptop second,** both first-class. Safe areas are respected, as in Study Director.

## 22. The shape of the code

```text
source/
  domain/        the schema module: kinds, roles, values, states, codecs (Ayana's domain layer)
  core/          pure: no screen, no storage, no clock (the date is passed in), no randomness
    rules.ts     every number the app uses, named, with its reason
    kernel/      ids, format numbers, the 04:00 day, dates (one module, section 3 question H)
    nutrition/   targets from RDA tables, dish totals, honest totals
    training/    today's metrics (agg, target, sug, streak, e1, standards, DOTS, plates)
    plan/        slots, choices, rotation, schedules and quotas, occurrences, plan checks
    reader/      the one-line reader: language, scanners, frames, costs, ranking (section 12)
    sky/         astronomy: sun, moon, tithi; the sky's model (section 11)
    derive/      what each screen shows, worked out from records, moments and the library
  data/          IndexedDB: the only code that touches storage; the write path; checkpoints; the old-data importer
  app/           commands (the one way anything is written), profiles, presentation resolution, start-up
  ui/kit/        colour roles, components, router, motion, SVG charts, the English/Hindi word list
  ui/art/        the jointed figure and muscle shapes
  ui/hero/       the day hero and the body hero: pure views from the sky's model to SVG, plus a small live controller
  ui/places/     screens: today, lifts, body, food, plan, library, people, more
  ui/presentations/  gym, everything, simple, care (data only)
content/         library: foods, exercises, RDA tables, standards, plans, towns, art poses and icons
vendor/          calendar (copied at a named commit), fonts, each with PROVENANCE and licence
prototypes/      the hero prototype and its reference pictures
```

**The rules of the code** (Practice Director's and Ayana's, plus three for this app):

1. `core` is pure. The same inputs always give the same result.
2. A screen never writes to storage. It issues a command; the command writes in one transaction, whole or not at all, through the one write path (section 18).
3. Every kind, role, value and state is declared once, in `domain/`, with its codec.
4. Dependencies point one way: `ui` → `app` → `core` → `domain` ← `data`. A test reads the import graph and fails on a wrong arrow. The reader's layers build only on the layers before them, as in Ayana.
5. Nothing that can be worked out is stored.
6. Every number lives in `core/rules.ts`. Reference tables (RDA, food composition, standards, towns) live in `content/` with their source.
7. Every word on screen comes from the typed word list. `hi.ts` must have every key of `en.ts`, so a missing Hindi word is a compile error. Simple-presentation entries are checked for the word limit.
8. Presentations are data. Screens and Today sections are registered once and named by presentations.

TypeScript stays strict (TypeScript 7, all current compiler flags) and type-aware linting stays.

## 23. Build, hosting and release

- **Build:** esbuild (already used here), with ES modules and code splitting, so each screen, the calendar, the reader and the library load only when used.
- **Offline:** a hand-written service worker of about a hundred lines, as Practice Director plans: the app shell first, then each screen's files and the library as they are first used.
- **Installable:** a web app manifest with icons, so it installs to a home screen and opens straight into the profile's Today.
- **Output** goes to `dist/` and is never committed.
- **Updates:** a new version waits until the person reloads. One calm line says it is ready, as in Study Director.
- **Dates:** the browser's new built-in `Temporal` is not required until your mother's phone and iPad Safari are confirmed to have it (question H).
- **Hosting: a Firebase project of its own,** modelled on Study Director:
  - a staging script (`build/stage-firebase.mjs`);
  - hosting headers;
  - a local launcher for testing;
  - one file (`release.config.mjs`) as the only source of release identity.

  No GitHub workflow deploys automatically; the owner deploys by hand. Credentials never enter the repo.
- **What goes:**
  - the single-file `index.html` build and its byte-equality check;
  - the CDN links (Google Fonts, Chart.js);
  - the smoke tests tied to the single file.

  The pure-logic tests of `tests/core.test.mjs` come over with the code they test.

## 24. What the owner still has to supply

**Content, for phase 2** (when the time comes):

- **Your mother:**
  - her slots and usual times;
  - the 2–4 foods she actually eats in each slot;
  - the precautions you want built in;
  - whether she reads digits as 1-2-3 or १-२-३;
  - her age, weight and any conditions, if targets are to be personal;
  - her town, for the sky;
  - **her phone's make and browser**, which settles question H and the reminder method.
- **Your sister:** the exercises for your mother, each with its dose, days or quota, slot and precautions.
- **You:** your own slots, foods and targets, for phase 3.

**Answers:** questions F–J in section 3.

## 25. Phases

Each phase leaves something usable daily.

| Phase | Delivers | Who can start using it |
|---|---|---|
| **0 Design** | The documents (section 26) and a design pass of about 14 boards: the design-system sheet; her Today in two states with the day hero; her "ate something else" sheet; her exercise card with the moving figure; your Today with the reader's preview; Food; an exercise page; the friend's Today with the body hero, and his Lifts and Body in the new look; first run with "set up for someone else"; the family door. Plus the **hero prototype** with its reference pictures. | You, to approve |
| **1 Foundations** | The domain schema, the write path with undo, IndexedDB databases with checkpoints and storage health, settings in three tiers. Profiles and presentations, the English/Hindi word list. The design-system kit with its SVG charts. The **Gym presentation in the new look with the same layout and the body hero, every current action proven by a journey test**. Bringing in old data by paste. The installable app, Firebase staging and release identity. | Your friend |
| **2 Your mother** | Slots, choices, schedules and quotas; her hardwired food and exercise plan; the Simple presentation in Hindi with the **Simple-sky day hero**; ate / done / not today / pain; reminders; "set up for someone else"; the family door. **Done when she has used it unaided.** | Your mother |
| **3 Food, nutrients and the reader** | First food library (after the licence checks), dishes, home measures, supplements, RDA targets, honest totals, plan checks. **The one-line reader** with its labelled test set. The Everything presentation's Today and Food. | You, your father |
| **4 Exercise library and art** | The single library (today's lifts plus walking, yoga, physio and breathing), exercise pages, the jointed SVG figure with poses and animation, glowing muscles | Everyone |
| **5 Calendar** | Plan screen with week and month views (Calendar copied in), planned against done, better reminder export | You, your sister |
| **6 Care** | Plan builder, plans sent as files and imported, seeing how her plan went | Your sister, you |
| **7 The living sky** | Clouds, stars, the land, a city's glow, moon and tithi cards, the fold on scroll at full quality | Everyone with the day hero |
| **Later** | Sync between devices (Study Director's engine once its overhaul is done; Ayana's merge rules); full backups and versions; print; Hindi read-aloud; Hindi voice into the reader; learning from corrections; word meanings for the reader | — |

Each phase is checked in screenshots at 390, 820 and 1440 px wide, in both themes and in every presentation it touches. The core logic has tests.

## 26. How the building is run

Practice Director's way, adapted, with Ayana's habit of prototyping first.

### The documents

Phase 0 splits this plan into:

| Document | Holds |
|---|---|
| `docs/PLAN.md` | What the app does |
| `docs/RULES.md` | Every automatic behaviour and number |
| `docs/DATA.md` | The schema, storage and write path |
| `docs/BUILD.md` | Stack, modules, what is reused |
| `docs/HERO.md` | The hero's design |
| `docs/READER.md` | The reader's design and measures |
| `docs/IMPLEMENTATION.md` | Work packages, each small enough for one session |
| `docs/DECISIONS.md` | Decided, reversed, parked, open |
| `docs/STATUS.md` | Where the building stands; updated by every session |
| `design/README.md` | The boards |

`AGENTS.md` and `CLAUDE.md` are rewritten to match. The documents are the authority. If code and a document disagree, a session says which is wrong; it does not quietly follow the code. When behaviour changes on the owner's word, the document changes in the same commit.

### The design canvas

- One HTML file per board in `design/mockup/`, with a picture of each in `design/reference/`. The design-system sheet is the rulebook: every screen is built only from what is on it.
- The hero's prototype and its reference pictures live in `prototypes/`, as in Ayana.
- Boards are shared with the owner for review as a private Claude artifact, as Practice Director's were.

### A session's routine

1. Read `CLAUDE.md`, `docs/STATUS.md` and its package.
2. Say what it will build, and ask anything that is truly the owner's to decide.
3. Build, with tests beside the code.
4. Prove it: checks pass, and screenshots are looked at beside the boards.
5. Update `STATUS.md`, commit, push.
6. Report: what works, three to six things to try, what was left out, and any question.

A session stops and asks when:

- documents contradict each other;
- a new dependency seems needed;
- a stored format would change after real use;
- anything would delete data;
- content it needs does not exist.

### Done means

- The package's own checks pass, and so do types, lint, the dependency-direction test, all unit tests and the budgets.
- Screens match their boards at three widths in both themes.
- Every control works by keyboard, shows focus, has a name and is at least 44 px to touch.
- Nothing worked out is stored, and nothing is written except through a command.
- For the Simple presentation: a real try with your mother.

### Budgets

| Measure | Budget |
|---|---|
| Tapping the icon to a usable Today, after the first visit, offline | Under 1 second on a phone |
| Any tap to a visible response | Under 0.1 second |
| Working out everything from a year of moments | Under 0.2 second on a phone |
| App shell and Today, compressed (Ayana's hero is about 30 KB compressed) | Under 150 KB |
| The reader reading one keystroke | Well inside one frame on an ordinary phone |
| The hero, moving | Costs the same as a still hero, measured on a slowed CPU |
| One profile's data after a year, without photos | Under 5 MB |

Each budget has a test.

### Tests follow what is at stake (Study Director and Ayana)

| Code | Test |
|---|---|
| Pure logic | Node's test runner |
| Storage, import, commands, undo, checkpoints | Tests at the right layer for every change, including failure part-way |
| The reader | Its labelled lines, with laws stated as tests (the same line always reads the same; adding a filler never changes the kind) |
| The sky's astronomy | Published tables, and properties (rise before noon before set; colour never jumps between minutes) |
| Journeys per presentation | A browser (Playwright with Chromium) |
| Safari on iPhone and iPad | The owner checks from a short list at each phase's end |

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
  Weights are always stored in kg; `U()` and `K()` convert for display and input.
- **Screens:**
  - **Today:** the stepper cockpit, repeat last set, quick text and voice log, finishing a workout with a summary and confetti, and the interactive front/back muscle map (weekly volume and recovery views). The weekly plan by muscle sits below it.
  - **Lifts:** searchable, muscle-grouped, collapsible exercise cards with Weight, Volume and Est. 1RM charts, next-session hints, and a PR banner.
  - **Body:** measurement charts; Strength Level standards for bench, squat, deadlift and overhead press; powerlifting Total and DOTS; the pull-up standard.
  - **More:** insights, a clickable 12-week heatmap, name, theme, units, and copy/paste backup.
  - **Overlays:** the workout timer bar, the rest timer with its beep, the log-set sheet with the plate calculator, the detail sheet, the welcome splash with a quote.
- **Worth carrying into `core/training` and `ui/art`:** `agg`, `target`, `sug`, `streak`, `e1` (Epley), `stdAt`, `pct`, `pctG`, `dotsScore`, `formatPlates`, `parseQuickLog`, `matchQuickExercise`; the strength tables, DOTS coefficients and pull-up thresholds; the procedural body SVG and region maps; the muscle groups and their colours; about 90 library exercises; the quotes.
- **Known debts:**
  - every change redraws every tab;
  - charts depend on a CDN and vanish offline;
  - backup is manual copy/paste only;
  - exercises are matched by exact name;
  - font sizes are fixed in px;
  - every string is hard-coded English;
  - there are no print styles.

## Appendix B: lessons from the illustration planner

The uploaded `daily_dinacharya_food_movement_planner.html` (about 2,500 lines of plain JavaScript) was an illustration only and is set aside.

**Ideas kept, in the new form:**

| Planner idea | Becomes |
|---|---|
| Meal slots holding several options | Slots and choices (section 10) |
| "Shuffle" | "Suggest another", fixed by date |
| Kitchen notes | Notes on a plan |
| Physio notes and a safety line | Precautions and notes on an exercise plan |
| A printable week | Later |

**Mistakes not to repeat:**

1. "Done" stored by weekday, not by date. Monday's tick stayed ticked every Monday, so there was no history at all. Moments, by date, fix this.
2. Plans pointing at options by **position in a list**. Deleting one quietly moved other days onto different meals, and editing an option changed its id. Stable ids fix this.
3. Writes with no guard, which crashed on partial data.
4. An import saved before it was checked, so one bad file broke the page on every load.
5. Placeholder text saved as real data.
6. Screen state (tab, language) saved inside the data.
7. Hindi and English side by side on every label.

## Appendix C: reference repositories and what to read

| Repository | Commit read | Read |
|---|---|---|
| [Practice-Director](https://github.com/oneshubhamt/Practice-Director) (branch `claude/wonderful-newton-9tktim`) | `583b55b` | `README.md`, `CLAUDE.md`, `docs/PLAN.md`, `docs/RULES.md` (sections 1, 7, 12, 13, 15), `docs/DATA.md`, `docs/BUILD.md`, `docs/IMPLEMENTATION.md` (sections 3–5), `docs/ECOSYSTEM.md`, `docs/STUDY_DIRECTOR_IDEAS.md`, `design/README.md`; pictures `design/reference/Design-system.png`, `Main.png`, `Phone-flow.png`, `Today-states.png`, `First-run.png` |
| [study-director](https://github.com/oneshubhamt/study-director) (`main`) | `3dc7787` | `AGENTS.md`, `docs/architecture.md`, `docs/areas/ui.md` (themes, skins, motion), `docs/areas/data-and-storage.md` (profiles; data a version cannot read; a database removed while the app was closed), `source/core/profiles.js`, `build/stage-firebase.mjs`, `release.config.mjs` |
| [calendar](https://github.com/oneshubhamt/calendar) (`main`, `@director/calendar` 1.2.0) | `a60c31c` | `README.md`, `docs/ARCHITECTURE.md` (host integrations, embedded UI and theme, recurrence), `docs/AYANA_INTEGRATION.md` (the host-owns-the-data rule), `src/core/types.ts`, `src/features/planning.ts`, `src/features/personal.ts` (routines), `src/interoperability/ics.ts`, `src/integration/study-director.ts` (an adapter example) |
| `my-ayana` (**private**, branch `funny-shannon-2`) | `c9b385d` | `README.md`, `ARCHITECTURE.md` (§1–6), `STYLE.md`, `DATA.md` (§1–7: principles, kinds, intents and moments, links and roles, values, the schema, storage, the one write path, settings in three tiers, every place data lives, several devices), `PARSER.md` (Parts 1–3), `HERO.md` (§1–4, §7, §12–13, §16), `prototypes/hero.html` and `prototypes/reference/`; code: `src/domain/graph/recurrence.ts`, `src/application/astronomy.ts`, `src/application/lattice/`, `src/application/reading/`, `src/presentation/hero/` |
| Health-Director (this repo, `working`) | `b0d5269` | Appendix A |
