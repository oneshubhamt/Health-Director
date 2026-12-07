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
  profileNameMaxChars: 40,
  versionVectorMaxDevices: 32,
  localMarkerMaxChars: 8192,
  storageHealthMaxProfiles: 32,
  databaseOpenTimeoutMs: 2500,
  databaseOpenAttempts: 2,
} as const;

export type LimitId = keyof typeof PRODUCTION_LIMITS;

export interface LimitNote {
  readonly unit: 'chars' | 'bytes' | 'entries' | 'milliseconds' | 'attempts';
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
    reason: 'Copy diagnostics holds the last 200 errors (BUILD §2): enough to see a pattern, small enough to paste.',
  },
  profileNameMaxChars: {
    unit: 'chars',
    reason:
      'A profile name is a first name or a word like "Maa", shown in a list. Forty characters fit any real name ' +
      'and keep a mistaken paste out of the device database.',
  },
  versionVectorMaxDevices: {
    unit: 'entries',
    reason:
      "Every record carries one counter per device that changed it (DATA §2). A family uses two or three devices per " +
      "person, and the sync engine drops devices dead for 30 days, so a vector longer than this was not written by this app.",
  },
  localMarkerMaxChars: {
    unit: 'chars',
    reason:
      'The storage-health marker and the device-only choices are small JSON in localStorage. A longer value was not ' +
      'written by this app, so it is held unread rather than parsed.',
  },
  storageHealthMaxProfiles: {
    unit: 'entries',
    reason: 'The storage-health marker keeps one line per profile on the device; a family has a handful.',
  },
  databaseOpenTimeoutMs: {
    unit: 'milliseconds',
    reason:
      'Opening IndexedDB can hang when another tab holds an old connection or the browser is busy. After this long ' +
      "the attempt is given up and tried once more, so start-up says what is wrong instead of waiting (Study Director's persistence).",
  },
  databaseOpenAttempts: {
    unit: 'attempts',
    reason: 'One retry clears a slow first open after the browser wakes; a second failure is reported, not hidden.',
  },
};
