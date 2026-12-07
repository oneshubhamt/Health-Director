/**
 * Kinds of record and fact that exist only for tests: the table of kinds ships empty in package 1.2
 * (each kind arrives with the package that uses it), and the write path is proven on these.
 */

import { guarded, optional, text, wholeNumber } from '../../source/domain/codec.ts';
import { declareFact, declareRecord, type AnyKind } from '../../source/domain/kinds.ts';

const BOOLEAN = guarded((value): value is boolean => typeof value === 'boolean', 'is not true or false');

/** A record: a note with text, perhaps pinned. */
export const NOTE = declareRecord({
  kind: 'test-note',
  format: { current: 1, readable: [1] },
  fields: { text: text(1, 200), pinned: optional(BOOLEAN) },
  sync: { key: 'id', fingerprint: 'fields', shard: 'hash', conflict: 'laterWins', tombstones: true, send: 'settle' },
});

/** A fact: a count on a day, perhaps keeping an occurrence. */
export const TALLY = declareFact({
  kind: 'test-tally',
  format: { current: 1, readable: [1] },
  fields: { count: wholeNumber(0, 1000), occ: optional(text(1, 80)) },
  sync: { key: 'id', fingerprint: 'fields-and-time', shard: 'month', conflict: 'laterWins', tombstones: true, send: 'settle' },
});

export const TEST_KINDS: readonly AnyKind[] = [NOTE, TALLY];
