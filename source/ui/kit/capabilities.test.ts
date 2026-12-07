/**
 * The start-up capability check (BUILD §2) names what is missing, in the contract's order.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BROWSER_FEATURE_IDS, BROWSER_FEATURE_NOTES, BROWSER_FEATURES } from '../../../contracts/browser-features.ts';
import { browserFeatures, missingFeatures } from './capabilities.ts';

const ALL = { indexedDB: true, temporal: true, randomUUID: true, randomValues: true, segmenter: true } as const;

describe('the capability check', () => {
  it('names nothing when everything is there, and each missing feature in order', () => {
    assert.deepEqual(missingFeatures(ALL), []);
    assert.deepEqual(missingFeatures({ ...ALL, segmenter: false, indexedDB: false }), ['indexedDB', 'segmenter']);
  });

  it('probes every feature in the contract, and each has a name and a reason', () => {
    assert.deepEqual([...BROWSER_FEATURE_IDS].sort(), Object.keys(BROWSER_FEATURES).sort());
    for (const id of BROWSER_FEATURE_IDS) assert.ok(BROWSER_FEATURE_NOTES[id].length > 0, id);
    assert.deepEqual(Object.keys({ indexedDB: true, ...browserFeatures() }).sort(), [...BROWSER_FEATURE_IDS].sort());
  });

  it('finds every feature but storage in Node 26, which has them all', () => {
    assert.deepEqual(missingFeatures({ indexedDB: true, ...browserFeatures() }), []);
  });
});
