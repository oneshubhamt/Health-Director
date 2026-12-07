import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { isProfileId } from '../domain/profile-id.ts';
import { encodeStartupMirror } from '../domain/startup-mirror.ts';
import { MemoryLocalStore } from '../../tests/browser/fake-browser.ts';
import { readStartupMirror, repairStartupMirror } from './startup-mirror.ts';

describe('reading the startup mirror from storage', () => {
  it('reads the key named in the canonical identities, and only that key', () => {
    const asked: string[] = [];
    readStartupMirror((key) => {
      asked.push(key);
      return null;
    });
    assert.deepEqual(asked, [LOCAL_STORAGE_KEYS.startupMirror]);
  });

  it('gives "unavailable" when storage cannot be read, and never throws', () => {
    const reading = readStartupMirror(() => {
      throw new Error('SecurityError: storage is disabled');
    });
    assert.deepEqual(reading, { status: 'unavailable' });
  });

  it('decodes what it finds', () => {
    const profile = 'prof_friend_mivq3k2a_0a1b2c3d';
    assert.ok(isProfileId(profile));
    const stored = encodeStartupMirror({
      v: 1,
      theme: 'light',
      lang: 'en',
      scale: 1,
      presentation: 'gym',
      profile,
    });
    assert.equal(readStartupMirror(() => stored).status, 'read');
    assert.equal(readStartupMirror(() => null).status, 'absent');
    assert.equal(readStartupMirror(() => 'not json').status, 'unreadable');
  });
});

describe('repairing the startup mirror from the truth', () => {
  const profile = 'prof_maa_miw2k7c0_3f9c2b1e';
  assert.ok(isProfileId(profile));
  const truth = { v: 1, theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', profile } as const;

  it('writes the truth over a mirror that differs, and keeps one that matches', () => {
    const store = new MemoryLocalStore();
    store.setItem(LOCAL_STORAGE_KEYS.startupMirror, encodeStartupMirror({ ...truth, theme: 'light', lang: 'en' }));
    assert.equal(repairStartupMirror(truth, store), 'written');
    assert.equal(store.getItem(LOCAL_STORAGE_KEYS.startupMirror), encodeStartupMirror(truth));
    assert.equal(repairStartupMirror(truth, store), 'kept');
  });

  it('writes over a damaged mirror, and leaves a newer version’s untouched', () => {
    const store = new MemoryLocalStore();
    store.setItem(LOCAL_STORAGE_KEYS.startupMirror, '{"v":1,"theme":');
    assert.equal(repairStartupMirror(truth, store), 'written');
    const newer = JSON.stringify({ v: 2, theme: 'dark', more: true });
    store.setItem(LOCAL_STORAGE_KEYS.startupMirror, newer);
    assert.equal(repairStartupMirror(truth, store), 'held-newer');
    assert.equal(store.getItem(LOCAL_STORAGE_KEYS.startupMirror), newer);
  });

  it('is no error when storage is blocked, full or missing: the mirror only spares a flash', () => {
    const blocked = new MemoryLocalStore();
    blocked.blocked = true;
    assert.equal(repairStartupMirror(truth, blocked), 'unavailable');
    const full = new MemoryLocalStore();
    full.full = true;
    assert.equal(repairStartupMirror(truth, full), 'unavailable');
    assert.equal(repairStartupMirror(truth, null), 'unavailable');
  });
});
