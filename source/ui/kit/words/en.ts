/**
 * Every word the app shows, in English (BUILD §1, rule 7). `hi.ts` must have every key here.
 *
 * Keys starting with `simple.` are labels of the Simple presentation and are held to its word limit
 * (`RULES.simpleLabelMaxWords`). Plain words, a fact first; no exclamation marks (PLAN §4).
 */

export const en = {
  /** The app's name: the same for everyone and in every language (DECISIONS, 7 Dec 2026). */
  'app.name': 'SwasthOS',
  'shell.status': 'The new app is being built.',
} as const;
