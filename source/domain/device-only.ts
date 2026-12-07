/**
 * Choices that belong to this device only (DATA §2, `swasthos.device-only`): never the truth about
 * anyone's data, never sent anywhere, safe to lose. Package 1.2 keeps whether persistent storage was
 * asked for, and the browser's answer, so it is asked once (Firefox asks the person) and the one plain
 * line about it can be shown. Hints seen join with the screens that show them.
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { guarded, literal, object, optional } from './codec.ts';
import { decodeLocalMarker, type LocalReading } from './local-marker.ts';
import { ISO_INSTANT_CODEC, type IsoInstant } from './time.ts';

export const DEVICE_ONLY_FORMAT = FORMAT_LEDGER.deviceOnly;

export interface PersistenceAnswer {
  /** When it was asked. */
  readonly asked: IsoInstant;
  /** Whether the browser agreed to keep this site's data unless the person clears it. */
  readonly granted: boolean;
}

export interface DeviceOnly {
  readonly v: typeof DEVICE_ONLY_FORMAT.current;
  readonly persistence?: PersistenceAnswer;
}

const BOOLEAN = guarded((value): value is boolean => typeof value === 'boolean', 'is not true or false');

const CODEC = object({
  v: literal(DEVICE_ONLY_FORMAT.current),
  persistence: optional(object({ asked: ISO_INSTANT_CODEC, granted: BOOLEAN })),
});

export function decodeDeviceOnly(raw: string | null): LocalReading<DeviceOnly> {
  return decodeLocalMarker(raw, DEVICE_ONLY_FORMAT, CODEC, 'deviceOnly');
}

export function encodeDeviceOnly(value: DeviceOnly): string {
  return JSON.stringify(
    value.persistence === undefined
      ? { v: value.v }
      : { v: value.v, persistence: { asked: value.persistence.asked, granted: value.persistence.granted } },
  );
}
