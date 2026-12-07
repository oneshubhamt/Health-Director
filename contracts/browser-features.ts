/**
 * The browser features the app cannot start without (BUILD §2: "A start-up check names any missing
 * browser feature and asks for an update rather than failing silently").
 *
 * This file is the authority. Start-up probes each one before it opens any storage, and names any that
 * is missing on screen, by the name here, with a request to update the browser. Features the app can do
 * without are not listed: Web Locks and `BroadcastChannel` (writes are then serialised by IndexedDB
 * alone, and other tabs are not told), `localStorage` (the startup mirror and markers are disposable)
 * and persistent storage (asked for, never required).
 *
 * As in `production-limits.ts`, the names and their reasons are separate, so only the names ship; the
 * reasons' type has every key, so a feature without its reason is a compile error.
 */

/** Each feature's name, shown to whoever helps: technical, the same in every language. */
export const BROWSER_FEATURES = {
  indexedDB: 'IndexedDB',
  temporal: 'Temporal',
  randomUUID: 'Web Crypto (randomUUID)',
  randomValues: 'Web Crypto (getRandomValues)',
  segmenter: 'Intl.Segmenter',
} as const;

export type BrowserFeatureId = keyof typeof BROWSER_FEATURES;

/** The order in which missing features are named. */
export const BROWSER_FEATURE_IDS = ['indexedDB', 'temporal', 'randomUUID', 'randomValues', 'segmenter'] as const satisfies readonly BrowserFeatureId[];

export const BROWSER_FEATURE_NOTES: { readonly [K in BrowserFeatureId]: string } = {
  indexedDB: "Each person's data, and the device's list of people, are kept in it (DATA §2).",
  temporal:
    'Every date and time is worked out with it (owner, 7 Dec 2026). Where the browser lacks it, the fallback is ' +
    'fetched first, so it is missing only if that fetch failed.',
  randomUUID: 'Every record and fact gets its id from it (DATA §1).',
  randomValues: 'Profile and device ids end in random digits from it (DATA §2).',
  segmenter: 'Names are measured in the characters a person sees, which Devanagari needs (`domain/codec.ts`).',
};
