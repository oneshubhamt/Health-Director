/**
 * The startup mirror in localStorage (DATA §2): read by the early boot script for the first paint, and
 * repaired from IndexedDB by the app. It is never read as the truth: the app's start-up reads the
 * person's settings from their database and writes the mirror from them, and nothing else in the app
 * reads it (a test holds the list of its readers).
 */

import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import type { MirrorRepair } from '../domain/store.ts';
import {
  decodeStartupMirror,
  encodeStartupMirror,
  type MirrorReading,
  type StartupMirror,
} from '../domain/startup-mirror.ts';
import type { LocalStore } from './environment.ts';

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

/**
 * Writes the mirror from the truth, if what is stored differs. A mirror written by a newer version is
 * left untouched (the newer version will repair it), and storage that cannot be reached is no error:
 * the mirror only spares the first paint a flash.
 */
export function repairStartupMirror(mirror: StartupMirror, store: LocalStore | null): MirrorRepair {
  if (store === null) return 'unavailable';
  const text = encodeStartupMirror(mirror);
  try {
    const stored = store.getItem(LOCAL_STORAGE_KEYS.startupMirror);
    if (stored === text) return 'kept';
    if (decodeStartupMirror(stored).status === 'newer') return 'held-newer';
    store.setItem(LOCAL_STORAGE_KEYS.startupMirror, text);
    return 'written';
  } catch {
    return 'unavailable';
  }
}
