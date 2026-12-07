/**
 * The envelope every record and fact carries (DATA §1), and the version vector that makes the data
 * ready for the sync engine from day one (DATA §2, owner 7 Dec 2026).
 *
 * | Field | Holds |
 * |---|---|
 * | `id` | a random version 4 UUID, made by the data layer; a setting's id is its key |
 * | `kind` | which kind it is |
 * | `v` | its format number |
 * | `at` | when it changed (records) or happened (facts) |
 * | `rev` | the version vector: for each device that changed it, that device's change counter then |
 *
 * There is no merging here, no change history and no compaction: only the stamp the engine needs.
 */

import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { fail, guarded, isPlainObject, succeed, within, type Codec } from './codec.ts';
import { isDeviceId, type DeviceId } from './device-id.ts';
import type { IsoInstant } from './time.ts';

declare const ENTRY_ID: unique symbol;
/** An entry id: a random version 4 UUID in lowercase, made by the data layer (the pure layers have no chance). */
export type EntryId = string & { readonly [ENTRY_ID]: true };

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

export function isEntryId(value: unknown): value is EntryId {
  return typeof value === 'string' && UUID_V4.test(value);
}

export const ENTRY_ID_CODEC = guarded(isEntryId, 'is not an entry id');

/**
 * A version vector: for each device that changed the entry, the value of that device's change counter
 * when it last did. Keys are device ids; values are whole numbers from 1. Its keys are kept sorted, so
 * the same vector is always the same text.
 */
export type Rev = Readonly<Record<string, number>>;

function isCounterValue(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 1;
}

export const REV_CODEC: Codec<Rev> = {
  decode: (value, path) => {
    if (!isPlainObject(value)) return fail(path, 'is not a version vector');
    const devices = Object.keys(value);
    if (devices.length === 0 || devices.length > PRODUCTION_LIMITS.versionVectorMaxDevices) {
      return fail(path, `does not have 1 to ${String(PRODUCTION_LIMITS.versionVectorMaxDevices)} devices`);
    }
    const out: Record<string, number> = {};
    for (const device of devices.sort()) {
      if (!isDeviceId(device)) return fail(within(path, '?'), 'is keyed by something that is not a device id');
      const counter = value[device];
      if (!isCounterValue(counter)) return fail(within(path, device), 'is not a whole number from 1');
      out[device] = counter;
    }
    return succeed(out);
  },
};

/** The vector after `device` changes the entry in the save batch numbered `counter`. */
export function stampRev(rev: Rev | null, device: DeviceId, counter: number): Rev {
  if (!isCounterValue(counter)) throw new RangeError('A change counter is a whole number from 1.');
  const out: Record<string, number> = {};
  for (const key of [...new Set([...Object.keys(rev ?? {}), device])].sort()) {
    out[key] = key === device ? counter : (rev?.[key] ?? counter);
  }
  return out;
}

/** Whether two vectors are the same: the same devices at the same counters. */
export function sameRev(a: Rev, b: Rev): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
}

/** The fields every record and fact has. */
export interface Envelope {
  readonly id: string;
  readonly kind: string;
  readonly v: number;
  readonly at: IsoInstant;
  readonly rev: Rev;
}

/** The names a kind's own fields may not take, because the envelope (and a fact's day) has them. */
export const ENVELOPE_FIELDS = ['id', 'kind', 'v', 'at', 'rev', 'day'] as const;
