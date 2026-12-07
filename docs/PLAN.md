# Health Director: the product plan

What the app does, for whom, and how it feels. Part of the Health Director redesign. Start at [MASTER_PLAN.md](MASTER_PLAN.md). Nothing here is built until [STATUS.md](STATUS.md) says so; until then, today's code is described by [ARCHITECTURE.md](ARCHITECTURE.md) and [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md).

## 1. What the app is for, and the test for everything in it

**A calm daily companion for food and movement, for each person in the family, organised around the slots of their day.**

It has five jobs:

1. Show each person what to eat or do now, and let them record it in one tap. *(Your mother)*
2. Log gym sets fast and show progress. *(Your friend)*
3. Turn what was eaten into a full nutrient picture against Indian reference values. That is arithmetic nobody does in their head. *(You)*
4. Let family write plans (food choices per slot, an exercise prescription), and catch mistakes in them. *(You, your sister)*
5. Teach each exercise with good art: how to do it, and which muscles it works. *(Everyone)*

**The test for anything we carry over:**

1. **Who needs it now?** If nobody needs it in the first phases, it waits (§14).
2. **What breaks without it?** If nothing breaks, it's a nice-to-have.
3. **What does it cost** in code, upkeep and screen clutter?
4. **Is it hard to add later?** Anything that shapes stored data is decided now: what is stored, ids, units, keeping people apart, occurrence keys, format numbers. Screens and features wait until they are needed.

## 2. Who it is for

One app, many people. Each person sees only the parts that matter to them.

| Person | Role | What matters to them |
|---|---|---|
| The owner | A doctor. Builds and runs the app. | Everything: training, food, macros and micros, planning for family |
| The owner's sister | A physiotherapist | Writing exercise plans for their mother, and seeing how they went |
| The owner's mother | Reads Hindi, plus very simple English of 3–4 words at most; struggles with technology | Food, gentle exercise, yoga, walking. **Ease of use for her is priority number one.** |
| The owner's father | — | Whatever fits; picks a presentation |
| The owner's friend | Wrote the original app (Plate Log) for gym tracking; has given permission; flexible | Gym only. **Must not be annoyed by new features.** |

The owner and the sister prescribe; the app (and Claude, while building it) points out mistakes in what they prescribe. They decide.

## 3. What the owner asked for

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

## 4. Principles of the experience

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

## 5. People, profiles and presentations

### Profiles

- Each person's data lives in its own IndexedDB database from the start ([DATA §2](DATA.md)).
- A device keeps a list of profiles. A profile id (`prof_<name>_<time>_<random>`) never changes with the name.
- There are no accounts and no passwords; this is not a privacy lock.
- For now each device has one profile. The "Who's using?" switcher comes only when a device is shared (§14).

### Presentations

A presentation is plain data: which screens appear and in what order, what Today shows, the text size it gives, the Cheer level, and how many numbers appear. There is **one look**, in light and dark, for every presentation. The language and light or dark are the person's own settings, chosen at first run and in settings, not part of a presentation (package 1.3).

| Presentation | For | What they see |
|---|---|---|
| **Gym** | your friend | The same screens and flows as today's Health Director, in the new look (§7): Today, Lifts, Body, More |
| **Everything** | you | Today (slots, the workout, a nutrient summary), Food, Training, Body, More (§8) |
| **Simple · सरल** | your mother | Hindi (chosen at first run), very large text, one scrolling day of big cards, no tab bar, no numbers, no settings in sight (§6) |
| **Care** (phase 5) | your sister, and you as doctor | The people you plan for, the libraries, a plan builder, how plans went |

Your father picks whichever fits. A profile stores its presentation plus any changes to it.

```ts
type PresentationId = 'gym' | 'everything' | 'simple';          // 'care' in phase 5

interface Presentation {          // source/domain/presentation.ts; the presets are in source/ui/presentations/
  id: PresentationId;
  scale: number;                  // the text and touch size it gives when chosen; Simple is the largest
  places: PlaceId[];              // tab bar order; [] means no tab bar (Simple)
  today: SectionId[];             // what Today shows, in order
  numbers: 'none' | 'simple' | 'full';
  cheer: 'off' | 'gentle' | 'lively';
  input: { stepper: boolean; quickLog: boolean; voice: boolean };
}
```

- **Screens and Today sections are registered once** (`source/ui/places/`). Each declares the data it needs, and presentations name them by id. Changing where a button sits for one person changes data, not code. A screen's code is fetched the first time it opens.
- **Places:** `today`, `food`, `training` (called Lifts in Gym), `body`, `more`, plus settings, which every presentation reaches. Each has an address (`#/today`), so the browser's back and forward move between screens; an address the presentation does not reach goes to Today.
- **First run:**
  1. Two big buttons: **हिंदी** and **English**.
  2. "Who is this for?", with the presentations as picture cards.

  Nothing is stored until a presentation is chosen. The profile is then made with that language and presentation, the presentation's text size, the device's light or dark and time zone, and the name "Me" (मैं), which can be changed later. Nothing else is asked (§4).
- **Settings basics** (package 1.3): language, light or dark, text size (in steps of an eighth), and who it is for. Each change shows at once, is saved behind it, and can be undone for a few seconds. Moving to another presentation also gives its text size.
- **"Set up for someone else":** you pick Simple, choose her plan, add her reminders and hand her the phone.
- **The For family door:** in the Simple presentation, settings sit behind a small "For family" door at the very bottom. Package 1.3 makes it a quiet link, which works by keyboard; whether it hides behind a long press is decided with your mother in phase 2.
- Anyone can be moved to another presentation from settings. Giving someone one more screen, and changing Cheer or how many numbers appear, come with the screens and features they change (they are additions to the settings, not a change of format).

## 6. Your mother: the Simple presentation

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
- **Dates and times** in Hindi via the browser's `hi-IN` formatting. Digits as she reads best ([STATUS §3](STATUS.md)).
- **Cheer: Lively.** A tick pops and a kind word appears; confetti only when the whole day is kept.
- **Reminders:** §11.
- **Done means she used it unaided.**

## 7. Your friend: the Gym presentation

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

## 8. You: the Everything presentation

- **Today:** your slots (the due one leads), your workout cockpit, and a nutrient summary for the day and the week.
- **Food:** your slots and choices, the food library, dishes, nutrients in full, and plan checks.
- **Training:** the Gym screens.
- **Body:** measurements.
- **More:** settings.
- **Adding food:** one tap on a planned choice, or the **food search** ([NUTRITION §1](NUTRITION.md)).

## 9. The day: slots, choices, repeat rules and occurrences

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
- **Dates:** days are `YYYY-MM-DD` strings, times `HH:MM`, instants UTC text to the millisecond (`2026-12-07T05:30:00.000Z`). Arithmetic uses `Temporal` (owner, 7 Dec 2026), filled in where a browser lacks it ([BUILD §2](BUILD.md)).

## 10. Exercises, the library and SVG art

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

## 11. Reminders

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

## 12. Charts, motion and look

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

## 13. Design without boards

To reach a working app fast and save effort, there is **no mock-up pass**:

- **The design system is built straight in code:** colour roles, type, spacing and motion tokens, and the kit's components.
- **A development-only kit gallery** shows every component in both themes and at the Simple scale. It serves as a living design sheet at almost no cost.
- **Review happens on real screens:** screenshots at 390, 820 and 1440 px in both themes, looked at by the owner.
- **The risk** is rework if the direction is wrong. It is reduced by showing the first real Today screens early: the end of phase 1 for your friend, the middle of phase 2 for your mother.

## 14. Deliberately later

None of these is lost; each is built when a real need appears.

| Item | Note |
|---|---|
| **Care presentation** | Phase 5: definitely |
| Plans and results sent between phones | With Care: files first |
| Sync between devices | Study Director's **new sync engine** (`Sync` branch, `docs/sync-design.md`): per-device change files overwritten in place, version vectors, a conflict rule per kind (`laterWins` for most of this app's kinds), month shards for facts. Health Director becomes its third consumer, after Study Director and Practice Director ([REFERENCES](REFERENCES.md)). |
| Backups and safety-net snapshots | The same engine's repository: immutable, verified, content-addressed versions; retention set by this app (for example latest, daily for a week, weekly for a month); a protected safety version before every restore; Drive, the Device Folder, or an "on this device" location; encryption by password. A real backup replaces Copy backup / Restore. |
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
