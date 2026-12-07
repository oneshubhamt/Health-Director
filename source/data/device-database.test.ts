/**
 * The device's own database (DATA §2): made at the first start with this installation's id in the same
 * upgrade transaction, the profile list and the active profile, and nothing guessed from damage.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DATABASES } from '../../contracts/canonical-identities.ts';
import { isDeviceId } from '../domain/device-id.ts';
import { makeProfileId } from '../domain/profile-id.ts';
import type { ProfileEntry } from '../domain/profile.ts';
import { StorageRefused } from '../domain/store.ts';
import { instantText } from '../domain/time.ts';
import type { ChangeNotice } from '../domain/change-notice.ts';
import { FakeBrowser, settle } from '../../tests/browser/fake-browser.ts';
import { rawOpen } from '../../tests/browser/setup.ts';
import { createStorage } from './storage.ts';

function entry(browser: FakeBrowser, name: string, random: string): ProfileEntry {
  return { id: makeProfileId(name, browser.clock.now, random), kind: 'profile', v: 1, at: instantText(browser.clock.now), name };
}

async function rawDevicePut(browser: FakeBrowser, store: string, value: unknown): Promise<void> {
  const database = await rawOpen(browser, DATABASES.device.name);
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(store, 'readwrite');
    transaction.objectStore(store).put(value);
    transaction.addEventListener('complete', () => {
      resolve();
    });
    transaction.addEventListener('abort', () => {
      reject(transaction.error ?? new Error('aborted'));
    });
  });
  database.close();
}

describe('the device database', () => {
  it('is made at the first start with a device id that says what the device is, which never changes', async () => {
    const browser = new FakeBrowser();
    const first = await createStorage(browser.tab()).openDevice();
    assert.ok(first.status === 'open');
    assert.ok(isDeviceId(first.store.device));
    assert.match(first.store.device, /^inst_iphone_safari_[a-z0-9]+_[a-f0-9]{8}$/u);
    assert.equal((await first.store.state()).fresh, true);
    first.store.close();
    browser.clock.advance({ hours: 72 });
    const again = await createStorage(browser.tab()).openDevice();
    assert.ok(again.status === 'open');
    assert.equal(again.store.device, first.store.device);
    assert.equal((await again.store.state()).fresh, false);
  });

  it('adds a profile and makes it active in one write, and tells the other tabs', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab());
    const other = createStorage(browser.tab());
    const heard: ChangeNotice[] = [];
    other.onNotice((notice) => heard.push(notice));
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    const maa = entry(browser, 'Maa', '3f9c2b1e');
    const papa = entry(browser, 'Papa', '0a1b2c3d');
    await opening.store.addProfile(maa, true);
    await opening.store.addProfile(papa, false);
    const state = await opening.store.state();
    assert.deepEqual(state.profiles.map((profile) => profile.name).sort(), ['Maa', 'Papa']);
    assert.equal(state.active, maa.id);
    await opening.store.setActive(papa.id);
    assert.equal((await opening.store.state()).active, papa.id);
    await assert.rejects(opening.store.addProfile(maa, false), 'a profile is never added twice');
    await settle();
    assert.deepEqual(heard, [
      { v: 1, database: 'device' },
      { v: 1, database: 'device' },
      { v: 1, database: 'device' },
    ]);
  });

  it('names no active profile from a damaged or dangling marker, and counts profiles it cannot read', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab());
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    const maa = entry(browser, 'Maa', '3f9c2b1e');
    await opening.store.addProfile(maa, true);
    await rawDevicePut(browser, 'device', { key: 'active', v: 1, profile: 'prof_ghost_miw2k7c0_00000000', at: maa.at });
    await rawDevicePut(browser, 'profiles', { ...maa, id: 'prof_newer_miw2k7c0_11111111', v: 2 });
    const state = await opening.store.state();
    assert.equal(state.active, null, 'the marker names a profile that is not on the list');
    assert.equal(state.held, 1);
    await rawDevicePut(browser, 'device', { key: 'active', v: 1, profile: 7, at: maa.at });
    assert.equal((await opening.store.state()).active, null);
  });

  it("refuses a profile entry its codec refuses, and changes nothing", async () => {
    const browser = new FakeBrowser();
    const opening = await createStorage(browser.tab()).openDevice();
    assert.ok(opening.status === 'open');
    const bad = { ...entry(browser, 'Maa', '3f9c2b1e'), name: ' Maa ' };
    await assert.rejects(opening.store.addProfile(bad, true), (error: unknown) => error instanceof StorageRefused && error.reason === 'invalid');
    assert.deepEqual((await opening.store.state()).profiles, []);
  });

  it("stops plainly when this device's id is gone", async () => {
    const browser = new FakeBrowser();
    const first = await createStorage(browser.tab()).openDevice();
    assert.ok(first.status === 'open');
    first.store.close();
    const database = await rawOpen(browser, DATABASES.device.name);
    await new Promise<void>((resolve) => {
      const transaction = database.transaction('device', 'readwrite');
      transaction.objectStore('device').delete('device');
      transaction.addEventListener('complete', () => {
        resolve();
      });
    });
    database.close();
    const again = await createStorage(browser.tab()).openDevice();
    assert.equal(again.status, 'damaged');
  });

  it('reads a device database a newer version laid out, and never writes to it', async () => {
    const browser = new FakeBrowser();
    const first = await createStorage(browser.tab()).openDevice();
    assert.ok(first.status === 'open');
    first.store.close();
    (await rawOpen(browser, DATABASES.device.name, 3, () => undefined)).close();
    const again = await createStorage(browser.tab()).openDevice();
    assert.ok(again.status === 'read-only');
    assert.equal(again.store.device, first.store.device);
    await assert.rejects(
      again.store.addProfile(entry(browser, 'Maa', '3f9c2b1e'), true),
      (error: unknown) => error instanceof StorageRefused && error.reason === 'read-only',
    );
  });
});
