/**
 * Persistent storage (DATA §2): asked for at the first real save with `navigator.storage.persist()`,
 * once per device, and the answer kept in the device-only choices, so the browser (Firefox asks the
 * person) is not asked again on every save, and the one plain line can be shown if it said no.
 */

import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { DEVICE_ONLY_FORMAT, decodeDeviceOnly, encodeDeviceOnly, type DeviceOnly } from '../domain/device-only.ts';
import type { LocalReading } from '../domain/local-marker.ts';
import type { PersistenceState } from '../domain/store.ts';
import type { IsoInstant } from '../domain/time.ts';
import type { StorageEnvironment } from './environment.ts';

export function readDeviceOnly(environment: StorageEnvironment): LocalReading<DeviceOnly> {
  if (environment.localStorage === null) return { status: 'unavailable' };
  try {
    return decodeDeviceOnly(environment.localStorage.getItem(LOCAL_STORAGE_KEYS.deviceOnly));
  } catch {
    return { status: 'unavailable' };
  }
}

function remember(environment: StorageEnvironment, current: DeviceOnly | null, granted: boolean, asked: IsoInstant): void {
  try {
    environment.localStorage?.setItem(
      LOCAL_STORAGE_KEYS.deviceOnly,
      encodeDeviceOnly({ ...(current ?? { v: DEVICE_ONLY_FORMAT.current }), persistence: { asked, granted } }),
    );
  } catch {
    // Not remembered: it will be asked again next time, which is harmless.
  }
}

/** Asks for persistent storage if this device has not been asked; says what the browser answered. */
export async function ensurePersistence(environment: StorageEnvironment, now: IsoInstant): Promise<PersistenceState> {
  const reading = readDeviceOnly(environment);
  if (reading.status === 'read' && reading.value.persistence !== undefined) {
    return reading.value.persistence.granted ? 'granted' : 'refused';
  }
  const manager = environment.persistence;
  if (manager === null) return 'unsupported';
  let granted: boolean;
  try {
    granted = (await manager.persisted()) || (await manager.persist());
  } catch {
    return 'unsupported';
  }
  // A newer version's choices are left as they are; the answer is still given.
  if (reading.status !== 'newer') remember(environment, reading.status === 'read' ? reading.value : null, granted, now);
  return granted ? 'granted' : 'refused';
}
