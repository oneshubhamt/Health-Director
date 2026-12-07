/**
 * Every word the app shows, in English (BUILD §1, rule 7). `hi.ts` must have every key here.
 *
 * Keys starting with `simple.` are labels of the Simple presentation and are held to its word limit
 * (`RULES.simpleLabelMaxWords`). Plain words, a fact first; no exclamation marks (PLAN §4).
 *
 * The lines that say "will be here" stand in for screens that later packages build (1.5–1.6 and phases
 * 2–3); each goes when its screen arrives.
 */

export const en = {
  /** The app's name: the same for everyone and in every language (DECISIONS, 7 Dec 2026). */
  'app.name': 'SwasthOS',

  // Each language is named in its own script, wherever it is offered.
  'language.hi': 'हिंदी',
  'language.en': 'English',

  // First run (PLAN §5).
  'firstRun.who': 'Who is this for?',
  'firstRun.back': 'Back',
  'firstRun.saving': 'Getting ready',
  'firstRun.failed': 'This device could not save that. Try again.',
  /** The profile's name until the person gives one; a name is never asked for before first use (PLAN §4). */
  'profile.defaultName': 'Me',

  // The presentations, as first run and settings offer them.
  'presentation.gym': 'Gym',
  'presentation.gym.line': 'Log sets fast and see your progress.',
  'presentation.everything': 'Everything',
  'presentation.everything.line': 'Food, training and nutrients, in full.',
  'presentation.simple': 'Simple · सरल',
  'presentation.simple.line': 'Very large text, and one tap for each thing.',

  // Places, and what each will hold.
  'place.tabs': 'Screens',
  'place.today': 'Today',
  'place.food': 'Food',
  'place.training': 'Training',
  'place.lifts': 'Lifts',
  'place.body': 'Body',
  'place.more': 'More',
  'place.food.line': 'Your slots, your choices and the food library will be here.',
  'place.training.line': 'Your lifts and their charts will be here.',
  'place.body.line': 'Your measurements will be here.',
  'place.more.settings': 'Settings',

  // Today's sections, and what each will hold.
  'section.slots': 'Your day',
  'section.slots.line': 'Your slots will be here, the one due now first.',
  'section.workout': 'Workout',
  'section.workout.line': 'Your workout will be here: log a set, repeat the last one, or type it.',
  'section.muscle-map': 'Muscles',
  'section.muscle-map.line': 'The muscles you trained this week will be shown here.',
  'section.week-plan': 'This week',
  'section.week-plan.line': 'Your plan for the week, by muscle, will be here.',
  'section.nutrients': 'Nutrients',
  'section.nutrients.line': "Today's and this week's nutrients will be here.",

  // The Simple presentation (PLAN §6): at most four words, no numbers.
  'simple.today': 'Today',
  'simple.day-strip': 'My day',
  'simple.day-strip.line': 'Coming soon',
  'simple.day-cards': 'Now',
  'simple.day-cards.line': 'Coming soon',
  'simple.family': 'For family',

  // Settings.
  'settings.title': 'Settings',
  'settings.back': 'Back',
  'settings.language': 'Language',
  'settings.theme': 'Light or dark',
  'theme.auto': 'As the device',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'settings.size': 'Text size',
  'settings.smaller': 'Smaller',
  'settings.larger': 'Larger',
  'settings.sizeNow': (percent: string) => `Now ${percent} of the standard size.`,
  'settings.who': 'Who it is for',
  'settings.who.line': 'This changes the screens, Today and the text size.',
  'settings.readOnly': "A newer version of SwasthOS saved this person's data. Update the app to change settings.",

  // The undo line at the foot of the screen (DATA §1).
  'undo.button': 'Undo',
  'undo.lang': 'Language changed.',
  'undo.theme': 'Light or dark changed.',
  'undo.scale': 'Text size changed.',
  'undo.presentation': 'Screens changed.',
  'undo.failed': 'Not undone: it changed since.',
  'save.failed': 'Not saved. Try again.',

  // What start-up found (DATA §2).
  'start.choose': 'Who is using SwasthOS?',
  'start.cleared': 'The browser removed the data saved here',
  'start.cleared.line':
    'What was recorded on this device is gone, and there is no copy to bring back yet. Plans written by family come back with the app.',
  'start.again': 'Start again',
  'start.stopped': 'SwasthOS cannot open its data',
  'start.stopped.damaged': 'The saved data is damaged. Nothing was changed.',
  'start.stopped.old-layout': 'The saved data is laid out in a way this version cannot read. Nothing was changed.',
  'start.stopped.blocked': 'Another SwasthOS tab is holding the data. Close it, then try again.',
  'start.stopped.unavailable': 'This browser does not let SwasthOS save anything here, as in a private window.',
  'start.stopped.missing': 'The saved data is not there.',
  'start.error': 'Something went wrong while SwasthOS was starting.',
  'start.retry': 'Try again',
  'start.held': 'A newer version of SwasthOS saved these settings. Update the app to open them.',
  'start.incomplete': 'Some of these settings are missing, so SwasthOS cannot show them.',

  // Lines at the top of the screen, while what they say holds.
  'notice.read-only': 'A newer version of SwasthOS saved this data. Update the app to make changes.',
  'notice.device-read-only': "A newer version of SwasthOS saved this device's list of people. Update the app.",
  'notice.behind': 'This device holds older data than it last saved: the browser may have put back an old copy.',
  'notice.persistence': "The browser may clear SwasthOS's data when the device runs short of space.",
  'notice.close': 'Close',

  // The start-up capability check (BUILD §2).
  'unsupported.title': 'This browser cannot run SwasthOS',
  'unsupported.missing': (names: string) => `It lacks ${names}.`,
  'unsupported.update': 'Update the browser, or open SwasthOS in another one.',
} as const;
