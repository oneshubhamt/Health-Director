/**
 * The two small markers beside the mirror in localStorage (DATA §2): the storage-health marker, written
 * after every good write, and the device-only choices, which remember the one time persistent storage
 * was asked for.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { decodeDeviceOnly } from '../domain/device-only.ts';
import { decodeStorageHealth } from '../domain/storage-health.ts';
import { instantText } from '../domain/time.ts';
import { NOTE } from '../../tests/fixtures/kinds.ts';
import { FakeBrowser, FakePersistence } from '../../tests/browser/fake-browser.ts';
import { withPerson } from '../../tests/browser/setup.ts';
import { ensurePersistence } from './persistence.ts';

describe('the storage-health marker', () => {
  it('records the counter of the last good write to each person, after it commits', async () => {
    const { browser, person, profile, device } = await withPerson();
    await person.write({ name: 'add', run: async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one' })) });
    const reading = decodeStorageHealth(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.storageHealth));
    assert.ok(reading.status === 'read');
    assert.equal(reading.value.device, device.device);
    assert.deepEqual(Object.entries(reading.value.profiles), [[profile, { counter: 2, at: instantText(browser.clock.now) }]]);
  });

  it("leaves a newer version's marker untouched, and a write still succeeds without it", async () => {
    const { browser, person } = await withPerson();
    const newer = JSON.stringify({ v: 9, anything: true });
    browser.localStorage.setItem(LOCAL_STORAGE_KEYS.storageHealth, newer);
    await person.write({ name: 'add', run: async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one' })) });
    assert.equal(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.storageHealth), newer);
    browser.localStorage.blocked = true;
    const written = await person.write({ name: 'add', run: async (tx) => Promise.resolve(tx.create(NOTE, { text: 'two' })) });
    assert.equal(written.counter, 3, 'the data is safe in IndexedDB; the marker is only a safety net');
  });
});

describe('persistent storage', () => {
  it('is asked for once per device, and the answer is remembered', async () => {
    const persistence = new FakePersistence(false);
    const browser = new FakeBrowser({ persistence });
    const now = instantText(browser.clock.now);
    assert.equal(await ensurePersistence(browser.tab(), now), 'refused');
    assert.equal(await ensurePersistence(browser.tab(), now), 'refused');
    assert.equal(persistence.asked, 1);
    const remembered = decodeDeviceOnly(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.deviceOnly));
    assert.ok(remembered.status === 'read');
    assert.deepEqual(remembered.value.persistence, { asked: now, granted: false });
  });

  it('is not asked when the browser already keeps the data, and says when it cannot be asked at all', async () => {
    const persistence = new FakePersistence(true);
    persistence.alreadyPersisted = true;
    const browser = new FakeBrowser({ persistence });
    assert.equal(await ensurePersistence(browser.tab(), instantText(browser.clock.now)), 'granted');
    assert.equal(persistence.asked, 0);
    const without = new FakeBrowser({ persistence: null });
    assert.equal(await ensurePersistence(without.tab(), instantText(without.clock.now)), 'unsupported');
  });

  it("answers, but does not write over, a newer version's device-only choices", async () => {
    const browser = new FakeBrowser({ persistence: new FakePersistence(true) });
    const newer = JSON.stringify({ v: 4, hints: ['x'] });
    browser.localStorage.setItem(LOCAL_STORAGE_KEYS.deviceOnly, newer);
    assert.equal(await ensurePersistence(browser.tab(), instantText(browser.clock.now)), 'granted');
    assert.equal(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.deviceOnly), newer);
  });
});
