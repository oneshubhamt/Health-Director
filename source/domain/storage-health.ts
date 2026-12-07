/**
 * The storage-health marker (DATA §2), which becomes the sync engine's recovery marker: in
 * localStorage, outside IndexedDB, it says that data existed here, whose (the profile id, which is the
 * library id), on which device, and the change counter at the last good write.
 *
 * If IndexedDB is later found empty, or behind, while this says data existed, the browser cleared or
 * rolled it back, and the app says so plainly rather than treating the device as new. It holds no
 * content: ids, counters and moments only.
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { fail, isPlainObject, literal, object, succeed, wholeNumber, within, type Codec } from './codec.ts';
import { DEVICE_ID_CODEC, type DeviceId } from './device-id.ts';
import { decodeLocalMarker, type LocalReading } from './local-marker.ts';
import { isProfileId, type ProfileId } from './profile-id.ts';
import { ISO_INSTANT_CODEC, type IsoInstant } from './time.ts';

export const STORAGE_HEALTH_FORMAT = FORMAT_LEDGER.storageHealth;

/** One profile's line: the counter and the moment of the last good write to its database. */
export interface SavedLine {
  readonly counter: number;
  readonly at: IsoInstant;
}

export interface StorageHealthMarker {
  readonly v: typeof STORAGE_HEALTH_FORMAT.current;
  readonly device: DeviceId;
  readonly profiles: Readonly<Record<ProfileId, SavedLine>>;
}

const LINE_CODEC = object({ counter: wholeNumber(1, Number.MAX_SAFE_INTEGER), at: ISO_INSTANT_CODEC });

const PROFILES_CODEC: Codec<Readonly<Record<ProfileId, SavedLine>>> = {
  decode: (value, path) => {
    if (!isPlainObject(value)) return fail(path, 'is not an object');
    const ids = Object.keys(value);
    if (ids.length > PRODUCTION_LIMITS.storageHealthMaxProfiles) return fail(path, 'has too many profiles');
    const out: Record<ProfileId, SavedLine> = {};
    for (const id of ids.sort()) {
      if (!isProfileId(id)) return fail(within(path, '?'), 'is keyed by something that is not a profile id');
      const line = LINE_CODEC.decode(value[id], within(path, id));
      if (!line.ok) return line;
      out[id] = line.value;
    }
    return succeed(out);
  },
};

const MARKER_CODEC = object({
  v: literal(STORAGE_HEALTH_FORMAT.current),
  device: DEVICE_ID_CODEC,
  profiles: PROFILES_CODEC,
});

export function decodeStorageHealth(raw: string | null): LocalReading<StorageHealthMarker> {
  return decodeLocalMarker(raw, STORAGE_HEALTH_FORMAT, MARKER_CODEC, 'storageHealth');
}

export function encodeStorageHealth(marker: StorageHealthMarker): string {
  const profiles: Record<string, SavedLine> = {};
  for (const id of Object.keys(marker.profiles).sort()) {
    const line = isProfileId(id) ? marker.profiles[id] : undefined;
    if (line !== undefined) profiles[id] = { counter: line.counter, at: line.at };
  }
  return JSON.stringify({ v: marker.v, device: marker.device, profiles });
}

/** The marker after a good write of `counter` to `profile`'s database, at `at`. */
export function recordGoodWrite(
  marker: StorageHealthMarker | null,
  device: DeviceId,
  profile: ProfileId,
  counter: number,
  at: IsoInstant,
): StorageHealthMarker {
  return {
    v: STORAGE_HEALTH_FORMAT.current,
    device,
    profiles: { ...marker?.profiles, [profile]: { counter, at } },
  };
}
