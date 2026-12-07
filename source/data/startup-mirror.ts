/**
 * Reads the startup mirror from localStorage (DATA §2). The data layer is the only code that
 * touches storage. Package 1.2 adds writing and repairing the mirror from IndexedDB.
 */

import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { decodeStartupMirror, type MirrorReading } from '../domain/startup-mirror.ts';

export type ReadItem = (key: string) => string | null;

function readFromLocalStorage(key: string): string | null {
  return localStorage.getItem(key);
}

/**
 * Reads and decodes the mirror. Storage that cannot be read at all (blocked, or disabled by the
 * browser) gives `unavailable`; it never throws.
 */
export function readStartupMirror(readItem: ReadItem = readFromLocalStorage): MirrorReading {
  let raw: string | null;
  try {
    raw = readItem(LOCAL_STORAGE_KEYS.startupMirror);
  } catch {
    return { status: 'unavailable' };
  }
  return decodeStartupMirror(raw);
}
