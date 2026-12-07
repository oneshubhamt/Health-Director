/**
 * The start-up capability check (BUILD §2): which of the features the app cannot start without
 * (`contracts/browser-features.ts`) this browser lacks. IndexedDB is probed by the data layer, the only
 * code that touches storage; the rest here. Run before anything opens storage, so a missing feature is
 * named on screen instead of failing silently.
 */

import { BROWSER_FEATURE_IDS, type BrowserFeatureId } from '../../../contracts/browser-features.ts';

export type FeatureProbe = { readonly [K in BrowserFeatureId]: boolean };

/** Whether this browser has each feature the app needs, but IndexedDB. */
export function browserFeatures(): Omit<FeatureProbe, 'indexedDB'> {
  const cryptoObject: unknown = Reflect.get(globalThis, 'crypto');
  const has = (name: string): boolean =>
    typeof cryptoObject === 'object' && cryptoObject !== null && typeof Reflect.get(cryptoObject, name) === 'function';
  return {
    temporal: typeof Reflect.get(globalThis, 'Temporal') === 'object',
    randomUUID: has('randomUUID'),
    randomValues: has('getRandomValues'),
    segmenter: typeof Reflect.get(Intl, 'Segmenter') === 'function',
  };
}

/** The features missing, in the contract's order. */
export function missingFeatures(probe: FeatureProbe): BrowserFeatureId[] {
  return BROWSER_FEATURE_IDS.filter((id) => !probe[id]);
}
