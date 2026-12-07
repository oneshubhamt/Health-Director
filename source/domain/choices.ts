/**
 * The small closed vocabularies that stored data and the screens share.
 */

/** The languages the app speaks (PLAN §5). Hindi is never shown beside English. */
export const LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof LANGUAGES)[number];

/** How light or dark the app looks; `auto` follows the device (PLAN §5, §12). */
export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** The presentations a person can be given (PLAN §5). Care joins in phase 5. */
export const PRESENTATION_IDS = ['gym', 'everything', 'simple'] as const;
export type PresentationId = (typeof PRESENTATION_IDS)[number];

/** Whether `value` is one of `options`. */
export function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return options.some((option) => option === value);
}
