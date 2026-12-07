/**
 * Opening and creating databases (DATA §2): created whole in one upgrade transaction, never re-created
 * empty for someone whose data the browser removed, checked on opening, read but never written when a
 * newer version laid them out, and given up on plainly when blocked.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DATABASES, LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { readCounterMarker, readLibraryMarker } from '../domain/markers.ts';
import { makeProfileId } from '../domain/profile-id.ts';
import { decodeStorageHealth } from '../domain/storage-health.ts';
import { StorageRefused } from '../domain/store.ts';
import { TEST_KINDS } from '../../tests/fixtures/kinds.ts';
import { FakeBrowser } from '../../tests/browser/fake-browser.ts';
import { SETTINGS, rawAll, rawDelete, rawOpen, rawPut, snapshot, withPerson } from '../../tests/browser/setup.ts';
import { openDatabase } from './idb.ts';
import { personDatabaseName } from './person-database.ts';
import { createStorage } from './storage.ts';

describe("creating a person's database", () => {
  it('makes its stores, markers and every setting in the one upgrade transaction', async () => {
    const { browser, profile, device } = await withPerson();
    const meta = await rawAll(browser, profile, 'meta');
    const library = meta.map(readLibraryMarker).find((reading) => reading.status === 'read');
    const counter = meta.map(readCounterMarker).find((reading) => reading.status === 'read');
    assert.equal(library?.status === 'read' ? library.entry.library : null, profile);
    assert.deepEqual(counter?.status === 'read' ? counter.entry : null, { key: 'counter', v: 1, device: device.device, value: 1 });
    const settings = await rawAll(browser, profile, 'settings');
    const ids = settings.map((entry): unknown => (typeof entry === 'object' && entry !== null ? Reflect.get(entry, 'id') : null));
    assert.deepEqual(ids.map(String).sort((a, b) => a.localeCompare(b)), ['lang', 'presentation', 'scale', 'theme', 'timeZone']);
    for (const entry of settings) {
      assert.ok(typeof entry === 'object' && entry !== null);
      assert.deepEqual(Reflect.get(entry, 'rev'), { [device.device]: 1 }, 'creation is the first save batch');
    }
    const health = decodeStorageHealth(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.storageHealth));
    assert.ok(health.status === 'read');
    assert.equal(health.value.device, device.device);
  });

  it('refuses to create over a database that is there, and leaves it as it was', async () => {
    const { browser, storage, device, profile } = await withPerson();
    const before = await snapshot(browser, profile);
    await assert.rejects(storage.createPerson(profile, device.device, { ...SETTINGS, theme: 'dark' }), /already there/u);
    assert.equal(await snapshot(browser, profile), before);
  });
});

describe("opening a person's database", () => {
  it('reports a database that is not there as missing, and does not create it', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab(), TEST_KINDS);
    const deviceOpening = await storage.openDevice();
    assert.ok(deviceOpening.status === 'open');
    const profile = makeProfileId('Papa', browser.clock.now, 'aaaaaaaa');
    const opening = await storage.openPerson(profile, deviceOpening.store.device);
    assert.equal(opening.status, 'missing');
    const names = (await browser.indexedDB.databases()).map((database) => database.name);
    assert.ok(!names.includes(personDatabaseName(profile)), `${JSON.stringify(names)} has no database for the missing person`);
  });

  it('stops plainly when a marker that creation wrote is gone or wrong', async () => {
    for (const damage of ['library', 'counter', 'wrong-owner'] as const) {
      const { browser, storage, device, profile } = await withPerson();
      if (damage === 'wrong-owner') {
        await rawPut(browser, profile, 'meta', [{ key: 'library', v: 1, library: makeProfileId('Other', browser.clock.now, 'bbbbbbbb'), at: '2026-12-07T05:30:00.000Z' }]);
      } else {
        await rawDelete(browser, profile, 'meta', damage);
      }
      const opening = await storage.openPerson(profile, device.device);
      assert.equal(opening.status, 'damaged', damage);
    }
  });

  it('reads a database a newer version laid out, and never writes to it', async () => {
    const { browser, storage, device, profile, person } = await withPerson();
    person.close();
    const newer = await rawOpen(browser, personDatabaseName(profile), 2, (database) => {
      database.createObjectStore('future', { keyPath: 'id' });
    });
    newer.close();
    const before = await snapshot(browser, profile);
    const opening = await storage.openPerson(profile, device.device);
    assert.ok(opening.status === 'read-only', opening.status);
    assert.equal(opening.layout, 2);
    assert.equal((await opening.store.read((tx) => tx.setting('lang')))?.value, 'hi');
    await assert.rejects(
      opening.store.write({ name: 'try', run: async (tx) => tx.setSetting('lang', 'en', await tx.setting('lang')) }),
      (error: unknown) => error instanceof StorageRefused && error.reason === 'read-only',
    );
    assert.equal(await snapshot(browser, profile), before);
  });

  it('closes its connection when another tab upgrades the database', async () => {
    const { browser, profile, person } = await withPerson();
    const newer = await rawOpen(browser, personDatabaseName(profile), 2, () => undefined);
    newer.close();
    await assert.rejects(person.counter(), /closed/u);
  });
});

describe('opening any database', () => {
  it('gives up on a blocked upgrade and says so, rather than waiting', async () => {
    const browser = new FakeBrowser();
    const holder = await rawOpen(browser, 'held', 1, () => undefined);
    const outcome = await openDatabase(browser.tab(), 'held', 2, () => 'create');
    assert.equal(outcome.status, 'blocked');
    holder.close();
  });

  it('tries once more after a time-out, then reports it, and closes a late success', async () => {
    const browser = new FakeBrowser({ immediateTimeouts: true });
    let upgrades = 0;
    const outcome = await openDatabase(browser.tab(), 'slow', 1, () => {
      upgrades += 1;
      return 'create';
    });
    // The time limit runs out before the database can answer, on both attempts.
    assert.equal(outcome.status, 'timeout');
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    assert.equal(upgrades, 1, 'the first attempt went on in the background and made the database; the second found it');
    // The late successes were closed, so nothing holds the database: an upgrade is not blocked.
    const after = await openDatabase(new FakeBrowser().tab(), 'unrelated', 1, () => 'create');
    assert.equal(after.status, 'opened');
    const upgraded = await rawOpen(browser, 'slow', 2, () => undefined);
    assert.equal(upgraded.version, 2);
    upgraded.close();
  });

  it("refuses an upgrade it does not know, leaving an older database exactly as it was", async () => {
    const browser = new FakeBrowser();
    const old = await rawOpen(browser, DATABASES.device.name, 1, (database) => {
      database.createObjectStore('ancient');
    });
    old.close();
    const outcome = await openDatabase(browser.tab(), DATABASES.device.name, 2, (_database, _transaction, from) => (from === 0 ? 'create' : 'refuse'));
    assert.deepEqual(outcome, { status: 'refused', from: 1 });
    const again = await rawOpen(browser, DATABASES.device.name);
    assert.equal(again.version, 1);
    assert.deepEqual([...again.objectStoreNames], ['ancient']);
    again.close();
  });
});
