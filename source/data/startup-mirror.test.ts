import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { isProfileId } from '../domain/profile-id.ts';
import { encodeStartupMirror } from '../domain/startup-mirror.ts';
import { readStartupMirror } from './startup-mirror.ts';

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
