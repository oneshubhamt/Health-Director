/**
 * Start-up (DATA §2): the device's database and the person's decide; the mirror is never read as the
 * truth; data the browser removed is said plainly; nothing is guessed.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { encodeStartupMirror, STARTUP_MIRROR_FORMAT } from '../domain/startup-mirror.ts';
import { makeProfileId } from '../domain/profile-id.ts';
import { timeZoneOf } from '../domain/time.ts';
import { createStorage } from '../data/storage.ts';
import { personDatabaseName } from '../data/person-database.ts';
import { FakeBrowser } from '../../tests/browser/fake-browser.ts';
import { rawDelete, rawPut } from '../../tests/browser/setup.ts';
import { createProfile } from './profiles.ts';
import { startUp } from './start-up.ts';
import { mirrorFrom } from './mirror.ts';

const KOLKATA = timeZoneOf('Asia/Kolkata');

async function deviceWithMaa(browser = new FakeBrowser()): Promise<{ browser: FakeBrowser; profile: ReturnType<typeof makeProfileId> }> {
  const storage = createStorage(browser.tab());
  const opening = await storage.openDevice();
  assert.ok(opening.status === 'open');
  const made = await createProfile(
    storage,
    opening.store,
    { name: 'Maa', lang: 'hi', presentation: 'simple', timeZone: KOLKATA, theme: 'dark', scale: 1.375 },
    browser.clock.now,
    (bytes) => '3f9c2b1e'.slice(0, bytes * 2),
  );
  made.person.close();
  opening.store.close();
  return { browser, profile: made.profile.id };
}

function deleteDatabase(browser: FakeBrowser, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = browser.indexedDB.deleteDatabase(name);
    request.addEventListener('success', () => {
      resolve();
    });
    request.addEventListener('error', () => {
      reject(request.error ?? new Error('delete failed'));
    });
  });
}

describe('start-up', () => {
  it('is the first run on a device with nothing on it and nothing known before', async () => {
    const browser = new FakeBrowser();
    const started = await startUp(createStorage(browser.tab()));
    assert.equal(started.status, 'first-run');
  });

  it('opens the active person and reads their settings from their database', async () => {
    const { browser, profile } = await deviceWithMaa();
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'ready', started.status);
    assert.equal(started.profile.id, profile);
    assert.deepEqual(started.settings, { theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', timeZone: KOLKATA });
    assert.deepEqual(started.notices, []);
    assert.equal(started.mirror, 'kept', 'making the profile already wrote the mirror');
  });

  it('never reads the mirror as the truth: a mirror that disagrees is rewritten from the database', async () => {
    const { browser, profile } = await deviceWithMaa();
    const stranger = makeProfileId('Stranger', browser.clock.now, 'deadbeef');
    const lie = encodeStartupMirror({ v: STARTUP_MIRROR_FORMAT, theme: 'light', lang: 'en', scale: 2, presentation: 'gym', profile: stranger });
    browser.localStorage.setItem(LOCAL_STORAGE_KEYS.startupMirror, lie);

    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'ready');
    assert.equal(started.profile.id, profile, 'the device database says who is using the app');
    const { settings } = started;
    assert.ok(settings !== null);
    assert.equal(settings.theme, 'dark', "the person's database says how it looks");
    assert.equal(started.mirror, 'written');
    assert.equal(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.startupMirror), encodeStartupMirror(mirrorFrom(settings, profile)));
  });

  it('is the first run, not a guess, when only a mirror is left: no profile is taken from it', async () => {
    const browser = new FakeBrowser();
    const someone = makeProfileId('Someone', browser.clock.now, 'deadbeef');
    browser.localStorage.setItem(
      LOCAL_STORAGE_KEYS.startupMirror,
      encodeStartupMirror({ v: STARTUP_MIRROR_FORMAT, theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', profile: someone }),
    );
    const started = await startUp(createStorage(browser.tab()));
    assert.equal(started.status, 'first-run');
  });

  it("says the browser cleared a person's data when their database is gone but the marker says it existed", async () => {
    const { browser, profile } = await deviceWithMaa();
    await deleteDatabase(browser, personDatabaseName(profile));
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'cleared', started.status);
    assert.deepEqual(started.lost, [profile]);
  });

  it('says the browser cleared everything when the device database is new but the marker says data existed', async () => {
    const { browser, profile } = await deviceWithMaa();
    await deleteDatabase(browser, 'swasthos');
    await deleteDatabase(browser, personDatabaseName(profile));
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'cleared', started.status);
    assert.deepEqual(started.lost, [profile]);
  });

  it('notices a database that holds fewer saves than this device last made', async () => {
    const { browser, profile } = await deviceWithMaa();
    const raw = browser.localStorage.getItem(LOCAL_STORAGE_KEYS.storageHealth);
    assert.ok(raw !== null);
    browser.localStorage.setItem(LOCAL_STORAGE_KEYS.storageHealth, raw.replace('"counter":1', '"counter":9'));
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'ready');
    assert.deepEqual(started.notices, ['behind']);
    assert.equal(started.profile.id, profile);
  });

  it('holds settings in a newer format: no mirror is written from a guess', async () => {
    const { browser, profile } = await deviceWithMaa();
    const before = browser.localStorage.getItem(LOCAL_STORAGE_KEYS.startupMirror);
    browser.localStorage.setItem(LOCAL_STORAGE_KEYS.startupMirror, '{"v":1,"theme":');
    await rawPut(browser, profile, 'settings', [{ id: 'theme', kind: 'setting', v: 2, at: '2026-12-07T05:30:00.000Z', rev: {}, value: 'x' }]);
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'ready');
    assert.equal(started.settings, null);
    assert.deepEqual(started.held, ['theme']);
    assert.deepEqual(started.notices, ['settings-held']);
    assert.equal(started.mirror, null);
    assert.notEqual(before, null);
    assert.equal(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.startupMirror), '{"v":1,"theme":', 'left as it was');
  });

  it('stops plainly, changing nothing, when the person database is damaged', async () => {
    const { browser, profile } = await deviceWithMaa();
    await rawDelete(browser, profile, 'meta', 'counter');
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'stopped');
    assert.equal(started.where, 'person');
    assert.equal(started.reason, 'damaged');
  });

  it('asks who is using the app when several profiles are listed and none is active', async () => {
    const { browser } = await deviceWithMaa();
    const storage = createStorage(browser.tab());
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    await createProfile(storage, opening.store, { name: 'Papa', lang: 'en', presentation: 'everything', timeZone: KOLKATA }, browser.clock.now, () => '0a1b2c3d');
    opening.store.close();
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = browser.indexedDB.open('swasthos');
      request.addEventListener('success', () => {
        resolve(request.result);
      });
    });
    await new Promise<void>((resolve) => {
      const transaction = database.transaction('device', 'readwrite');
      transaction.objectStore('device').delete('active');
      transaction.addEventListener('complete', () => {
        resolve();
      });
    });
    database.close();
    const started = await startUp(createStorage(browser.tab()));
    assert.ok(started.status === 'choose', started.status);
    assert.equal(started.profiles.length, 2);
  });
});
