/**
 * Production limits: caps on counts and sizes, each with its reason.
 *
 * This file is the authority (BUILD §2). Product thresholds (what the app judges or shows) live in
 * `source/core/rules.ts`; engineering caps and budgets live in `contracts/`.
 *
 * As in `rules.ts`, the values and their notes are separate so that only the values ship; the notes'
 * type has every key, so a cap without its reason is a compile error.
 */

export const PRODUCTION_LIMITS = {
  startupMirrorMaxChars: 1024,
  bootScriptMaxBytes: 3000,
  diagnosticsErrors: 200,
} as const;

export type LimitId = keyof typeof PRODUCTION_LIMITS;

export interface LimitNote {
  readonly unit: 'chars' | 'bytes' | 'entries';
  readonly reason: string;
}

export const LIMIT_NOTES: { readonly [K in LimitId]: LimitNote } = {
  startupMirrorMaxChars: {
    unit: 'chars',
    reason:
      'The startup mirror holds five short fields. A longer value was not written by this app, so the ' +
      'boot script ignores it rather than spend first-paint time parsing it.',
  },
  bootScriptMaxBytes: {
    unit: 'bytes',
    reason:
      'The early boot script is inlined in the page and runs before the first paint on every start. ' +
      'It reads the mirror and sets a few attributes; anything larger means it has pulled in code it should not.',
  },
  diagnosticsErrors: {
    unit: 'entries',
    reason: 'Copy diagnostics holds the last 200 errors (BUILD §2). Used from package 1.2.',
  },
};
