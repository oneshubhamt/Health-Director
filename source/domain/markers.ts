/**
 * Operational markers: small entries the databases keep about themselves, never anyone's content
 * (`operational` and `device-only` in `contracts/data-architecture.ts`).
 *
 * In the device database's `device` store:
 * - `device`: this installation's device id and when it was first used;
 * - `active`: which profile is in use on this device.
 *
 * In each person's `meta` store:
 * - `library`: whose database this is (the profile id, which doubles as the library id a second
 *   device adopts, DATA §2) and when it was made;
 * - `counter`: this device's change counter, raised once per committed save batch (DATA §2).
 *
 * Each is written in the same upgrade transaction that creates its store. Found missing later, it means
 * the database is damaged: start-up stops plainly rather than inventing a replacement (Revision Director).
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { literal, object, wholeNumber } from './codec.ts';
import { DEVICE_ID_CODEC, type DeviceId } from './device-id.ts';
import { readEntry, type Reading } from './kinds.ts';
import { PROFILE_ID_CODEC, type ProfileId } from './profile-id.ts';
import { ISO_INSTANT_CODEC, type IsoInstant } from './time.ts';

const FORMATS = FORMAT_LEDGER.markers;

export interface DeviceMarker {
  readonly key: 'device';
  readonly v: typeof FORMATS.device.current;
  readonly id: DeviceId;
  /** When this installation first started. */
  readonly at: IsoInstant;
}

export interface ActiveMarker {
  readonly key: 'active';
  readonly v: typeof FORMATS.active.current;
  readonly profile: ProfileId;
  readonly at: IsoInstant;
}

export interface LibraryMarker {
  readonly key: 'library';
  readonly v: typeof FORMATS.library.current;
  readonly library: ProfileId;
  /** When the database was made. */
  readonly at: IsoInstant;
}

export interface CounterMarker {
  readonly key: 'counter';
  readonly v: typeof FORMATS.counter.current;
  /** The device whose counter this is. */
  readonly device: DeviceId;
  /** How many save batches this device has committed to this database. */
  readonly value: number;
}

const DEVICE_CODEC = object({ key: literal('device'), v: literal(FORMATS.device.current), id: DEVICE_ID_CODEC, at: ISO_INSTANT_CODEC });
const ACTIVE_CODEC = object({ key: literal('active'), v: literal(FORMATS.active.current), profile: PROFILE_ID_CODEC, at: ISO_INSTANT_CODEC });
const LIBRARY_CODEC = object({ key: literal('library'), v: literal(FORMATS.library.current), library: PROFILE_ID_CODEC, at: ISO_INSTANT_CODEC });
const COUNTER_CODEC = object({
  key: literal('counter'),
  v: literal(FORMATS.counter.current),
  device: DEVICE_ID_CODEC,
  value: wholeNumber(0, Number.MAX_SAFE_INTEGER),
});

export const MARKER_KEYS = ['device', 'active', 'library', 'counter'] as const;

export function readDeviceMarker(raw: unknown): Reading<DeviceMarker> {
  return readEntry(FORMATS.device, DEVICE_CODEC, raw, 'device');
}

export function readActiveMarker(raw: unknown): Reading<ActiveMarker> {
  return readEntry(FORMATS.active, ACTIVE_CODEC, raw, 'active');
}

export function readLibraryMarker(raw: unknown): Reading<LibraryMarker> {
  return readEntry(FORMATS.library, LIBRARY_CODEC, raw, 'library');
}

export function readCounterMarker(raw: unknown): Reading<CounterMarker> {
  return readEntry(FORMATS.counter, COUNTER_CODEC, raw, 'counter');
}
