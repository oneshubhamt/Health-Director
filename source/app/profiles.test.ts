/**
 * Making a profile (PLAN §5): its database first, whole, then its line on the device, then the mirror.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { decodeStartupMirror } from '../domain/startup-mirror.ts';
import { StorageRefused } from '../domain/store.ts';
import { timeZoneOf } from '../domain/time.ts';
import { createStorage } from '../data/storage.ts';
import { personDatabaseName } from '../data/person-database.ts';
import { FakeBrowser } from '../../tests/browser/fake-browser.ts';
import { createProfile } from './profiles.ts';

const KOLKATA = timeZoneOf('Asia/Kolkata');

describe('making a profile', () => {
  it('creates the database with the settings, lists the profile as active, and writes the mirror', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab());
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    const made = await createProfile(storage, opening.store, { name: 'माँ', lang: 'hi', presentation: 'simple', timeZone: KOLKATA, scale: 1.375 }, browser.clock.now, () => '3f9c2b1e');
    assert.match(made.profile.id, /^prof_profile_[a-z0-9]+_3f9c2b1e$/u, 'a name in Devanagari gives the plain part "profile"');
    assert.equal(made.profile.name, 'माँ');
    const state = await opening.store.state();
    assert.equal(state.active, made.profile.id);
    assert.deepEqual(state.profiles, [made.profile]);
    assert.equal((await made.person.read((tx) => tx.setting('presentation')))?.value, 'simple');
    const mirror = decodeStartupMirror(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.startupMirror));
    assert.ok(mirror.status === 'read');
    assert.deepEqual(mirror.mirror, { v: 1, theme: 'auto', lang: 'hi', scale: 1.375, presentation: 'simple', profile: made.profile.id });
    assert.equal(made.mirror, 'written');
  });

  it('refuses a name it cannot keep before anything is made', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab());
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    for (const name of ['', '  Maa', 'x'.repeat(41), 'Ma\u0000a']) {
      await assert.rejects(
        createProfile(storage, opening.store, { name, lang: 'en', presentation: 'gym', timeZone: KOLKATA }, browser.clock.now, () => '3f9c2b1e'),
        (error: unknown) => error instanceof StorageRefused && error.reason === 'invalid',
        JSON.stringify(name),
      );
    }
    assert.deepEqual((await browser.indexedDB.databases()).map((database) => database.name), ['swasthos']);
    assert.deepEqual((await opening.store.state()).profiles, []);
  });

  it('keeps the database first: a profile line that fails leaves an unlisted database, never a listed person without one', async () => {
    const browser = new FakeBrowser();
    const storage = createStorage(browser.tab());
    const opening = await storage.openDevice();
    assert.ok(opening.status === 'open');
    const first = await createProfile(storage, opening.store, { name: 'Maa', lang: 'hi', presentation: 'simple', timeZone: KOLKATA }, browser.clock.now, () => '3f9c2b1e');
    // The same id again: the database is there, so it is not made over, and the list is not touched.
    await assert.rejects(
      createProfile(storage, opening.store, { name: 'Maa', lang: 'en', presentation: 'gym', timeZone: KOLKATA }, browser.clock.now, () => '3f9c2b1e'),
      /already there/u,
    );
    assert.deepEqual((await opening.store.state()).profiles, [first.profile]);
    const names = (await browser.indexedDB.databases()).map((database) => String(database.name)).sort((a, b) => a.localeCompare(b));
    assert.deepEqual(names, ['swasthos', personDatabaseName(first.profile.id)]);
  });
});
