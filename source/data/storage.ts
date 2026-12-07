/**
 * The data layer as the app sees it: one `StoragePort` (`domain/store.ts`) over the browser's storage.
 * The composition root makes it once, from the real environment; tests make it over an in-memory
 * IndexedDB and a stand-in localStorage.
 */

import { KINDS, type AnyKind } from '../domain/kinds.ts';
import type { StoragePort } from '../domain/store.ts';
import { openDeviceDatabase } from './device-database.ts';
import type { StorageEnvironment } from './environment.ts';
import { Notices } from './notices.ts';
import { createPersonDatabase, openPersonDatabase } from './person-database.ts';
import { ensurePersistence, readDeviceOnly } from './persistence.ts';
import { repairStartupMirror } from './startup-mirror.ts';
import { readStorageHealth } from './storage-health.ts';

export interface Storage extends StoragePort {
  /** Stops listening to other tabs. */
  close(): void;
}

/** The data layer over `environment`, with the table of kinds the person stores keep. */
export function createStorage(environment: StorageEnvironment, kinds: readonly AnyKind[] = KINDS): Storage {
  const notices = new Notices(environment);
  const context = { environment, notices, kinds };
  return {
    openDevice: () => openDeviceDatabase(environment, notices),
    openPerson: (profile, device) => openPersonDatabase(context, profile, device),
    createPerson: (profile, device, settings) => createPersonDatabase(context, profile, device, settings),
    readHealth: () => readStorageHealth(environment),
    repairMirror: (mirror) => repairStartupMirror(mirror, environment.localStorage),
    readDeviceOnly: () => readDeviceOnly(environment),
    ensurePersistence: (now) => ensurePersistence(environment, now),
    onNotice: (listener) => notices.listen(listener),
    close: () => {
      notices.close();
    },
  };
}
