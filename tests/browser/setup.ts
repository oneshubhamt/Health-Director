/**
 * Shared set-up for the data and app tests: a fake browser with a person's database made the way the
 * app makes it, and raw access to that database, for putting in what an older or newer version, or a
 * damaged disk, would have left.
 */

import assert from 'node:assert/strict';
import { createStorage, type Storage } from '../../source/data/storage.ts';
import { personDatabaseName } from '../../source/data/person-database.ts';
import type { AnyKind } from '../../source/domain/kinds.ts';
import { makeProfileId, type ProfileId } from '../../source/domain/profile-id.ts';
import type { SettingValues } from '../../source/domain/settings.ts';
import type { DeviceStore, PersonStore } from '../../source/domain/store.ts';
import { timeZoneOf } from '../../source/domain/time.ts';
import { TEST_KINDS } from '../fixtures/kinds.ts';
import { FakeBrowser } from './fake-browser.ts';

export const SETTINGS: SettingValues = {
  theme: 'auto',
  lang: 'hi',
  scale: 1.375,
  presentation: 'simple',
  timeZone: timeZoneOf('Asia/Kolkata'),
};

export interface Opened {
  readonly browser: FakeBrowser;
  readonly storage: Storage;
  readonly device: DeviceStore;
  readonly person: PersonStore;
  readonly profile: ProfileId;
}

export async function openDevice(storage: Storage): Promise<DeviceStore> {
  const opening = await storage.openDevice();
  assert.ok(opening.status === 'open', opening.status);
  return opening.store;
}

/** A fake browser with one person's database, made as the app makes it (not yet on the device list). */
export async function withPerson(kinds: readonly AnyKind[] = TEST_KINDS, browser = new FakeBrowser()): Promise<Opened> {
  const storage = createStorage(browser.tab(), kinds);
  const device = await openDevice(storage);
  const profile = makeProfileId('Maa', browser.clock.now, '3f9c2b1e');
  const person = await storage.createPerson(profile, device.device, SETTINGS);
  return { browser, storage, device, person, profile };
}

/** Opens a database directly, at whatever version it has, for raw reads and writes. */
export function rawOpen(browser: FakeBrowser, name: string, version?: number, upgrade?: (database: IDBDatabase) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? browser.indexedDB.open(name) : browser.indexedDB.open(name, version);
    request.addEventListener('upgradeneeded', () => {
      upgrade?.(request.result);
    });
    request.addEventListener('success', () => {
      resolve(request.result);
    });
    request.addEventListener('error', () => {
      reject(request.error ?? new Error('open failed'));
    });
  });
}

function done(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => {
      resolve();
    });
    transaction.addEventListener('abort', () => {
      reject(transaction.error ?? new Error('aborted'));
    });
  });
}

/** Every value in a store of the person's database, as stored. */
export async function rawAll(browser: FakeBrowser, profile: ProfileId, store: string): Promise<unknown[]> {
  const database = await rawOpen(browser, personDatabaseName(profile));
  try {
    const transaction = database.transaction(store, 'readonly');
    const request = transaction.objectStore(store).getAll();
    await done(transaction);
    const result: unknown = request.result;
    assert.ok(Array.isArray(result));
    const values: unknown[] = [];
    for (let at = 0; at < result.length; at += 1) {
      const value: unknown = result[at];
      values.push(value);
    }
    return values;
  } finally {
    database.close();
  }
}

/** Puts values straight into a store of the person's database, as another version or a damaged disk would. */
export async function rawPut(browser: FakeBrowser, profile: ProfileId, store: string, values: readonly unknown[]): Promise<void> {
  const database = await rawOpen(browser, personDatabaseName(profile));
  try {
    const transaction = database.transaction(store, 'readwrite');
    for (const value of values) transaction.objectStore(store).put(value);
    await done(transaction);
  } finally {
    database.close();
  }
}

/** Deletes a key straight from a store of the person's database. */
export async function rawDelete(browser: FakeBrowser, profile: ProfileId, store: string, key: string): Promise<void> {
  const database = await rawOpen(browser, personDatabaseName(profile));
  try {
    const transaction = database.transaction(store, 'readwrite');
    transaction.objectStore(store).delete(key);
    await done(transaction);
  } finally {
    database.close();
  }
}

/** Everything in the person's database, as text, to show that something left it untouched. */
export async function snapshot(browser: FakeBrowser, profile: ProfileId): Promise<string> {
  const stores = ['records', 'facts', 'settings', 'meta'];
  const contents = await Promise.all(stores.map(async (store) => [store, await rawAll(browser, profile, store)] as const));
  return JSON.stringify(contents);
}
