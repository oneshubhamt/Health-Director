/**
 * Performance budgets: what the app must stay within, and why.
 *
 * This file is the authority (BUILD §2); the budgets were set in BUILD §3. Each budget has a test:
 * `tools/budgets.ts` declares how each one is measured, or which package brings what it measures,
 * and `tests/budgets.test.ts` runs them. Sizes use decimal units: 1 KB is 1,000 bytes.
 */

export interface Budget {
  /** What is measured, in plain words. */
  readonly measures: string;
  readonly limit: number;
  readonly unit: 'ms' | 'bytes';
  readonly reason: string;
  readonly source: string;
}

export const PERFORMANCE_BUDGETS = {
  startOffline: {
    measures: 'Tapping the icon to a usable Today, offline, after the first visit, on a phone',
    limit: 1000,
    unit: 'ms',
    reason:
      'The app is opened many times a day, by people who will not wait for it. About a second is where ' +
      'waiting starts to be noticed and the flow of thought breaks (Nielsen, Usability Engineering, 1993).',
    source: 'BUILD §3 (owner)',
  },
  tapResponse: {
    measures: 'Any tap to a visible response',
    limit: 100,
    unit: 'ms',
    reason:
      'Under a tenth of a second a response feels instant ("instant, then true", PLAN §4); slower, ' +
      'a tap feels unanswered and is tapped again (Nielsen, Usability Engineering, 1993).',
    source: 'BUILD §3 (owner)',
  },
  yearOfFacts: {
    measures: 'Working out a year of facts, on a phone',
    limit: 200,
    unit: 'ms',
    reason:
      'Nothing that can be worked out is stored (rule 5), so totals, streaks and findings are worked out ' +
      'again whenever data changes. That must stay quick with a year of history.',
    source: 'BUILD §3 (owner)',
  },
  shellCompressed: {
    measures: 'App shell and Today, compressed',
    limit: 150_000,
    unit: 'bytes',
    reason:
      'These are the bytes that must arrive before Today can show, on first visit and after each update, ' +
      'often over a phone connection. Each screen and the library load only when used.',
    source: 'BUILD §3 (owner)',
  },
  personYear: {
    measures: "One person's data after a year",
    limit: 5_000_000,
    unit: 'bytes',
    reason:
      'Browsers limit and may evict what a site stores. Keeping a person small keeps their data well inside ' +
      'those limits, and keeps later backups and sync quick.',
    source: 'BUILD §3 (owner)',
  },
} as const satisfies Readonly<Record<string, Budget>>;

export type BudgetId = keyof typeof PERFORMANCE_BUDGETS;
