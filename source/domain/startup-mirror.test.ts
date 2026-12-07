import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import {
  STARTUP_MIRROR_FORMAT,
  decodeStartupMirror,
  encodeStartupMirror,
  type StartupMirror,
} from './startup-mirror.ts';
import { isProfileId, type ProfileId } from './profile-id.ts';

/** A profile id for a test, checked as the app checks one. */
function profileId(text: string): ProfileId {
  if (!isProfileId(text)) throw new Error(`Not a profile id: ${text}`);
  return text;
}

const MIRROR: StartupMirror = {
  v: STARTUP_MIRROR_FORMAT,
  theme: 'dark',
  lang: 'hi',
  scale: 1.375,
  presentation: 'simple',
  profile: profileId('prof_maa_miw2k7c0_3f9c2b1e'),
};

/** The mirror's JSON with one field replaced. */
function withField(field: string, value: unknown): string {
  return JSON.stringify({ ...MIRROR, [field]: value });
}

describe('the startup mirror codec', () => {
  it('reads back what it writes, and writes it again the same (round trip)', () => {
    const text = encodeStartupMirror(MIRROR);
    const reading = decodeStartupMirror(text);
    assert.deepEqual(reading, { status: 'read', mirror: MIRROR });
    // deepEqual narrows the reading to the read case, so its mirror can be written again.
    assert.equal(encodeStartupMirror(reading.mirror), text);
  });

  it('takes its format number from the format ledger', () => {
    assert.equal(STARTUP_MIRROR_FORMAT, FORMAT_LEDGER.startupMirror.current);
    assert.ok(FORMAT_LEDGER.startupMirror.readable.includes(STARTUP_MIRROR_FORMAT));
  });

  it('says nothing is stored when nothing is stored', () => {
    assert.deepEqual(decodeStartupMirror(null), { status: 'absent' });
  });

  it("holds a newer version's mirror as newer, never as readable data", () => {
    const newer = STARTUP_MIRROR_FORMAT + 1;
    assert.deepEqual(decodeStartupMirror(withField('v', newer)), { status: 'newer', v: newer });
    // A newer mirror is recognised by its number alone, whatever else it holds.
    assert.deepEqual(decodeStartupMirror(JSON.stringify({ v: newer, colour: 'teal' })), {
      status: 'newer',
      v: newer,
    });
  });

  it('uses a mirror whole or not at all: any bad field makes it unreadable', () => {
    const bad: readonly (readonly [string, unknown])[] = [
      ['v', STARTUP_MIRROR_FORMAT - 1],
      ['v', 1.5],
      ['v', '1'],
      ['theme', 'sepia'],
      ['lang', 'fr'],
      ['scale', 0],
      ['scale', -1],
      ['scale', '1.2'],
      ['scale', null],
      ['presentation', 'care'],
      ['profile', 'maa'],
      ['profile', 'prof_'],
      ['profile', 'prof_has space'],
      ['profile', 'prof_maa_1765100000000_k3x9'],
      ['profile', 'prof_Maa_miw2k7c0_3f9c2b1e'],
      ['profile', 42],
    ];
    for (const [field, value] of bad) {
      assert.equal(decodeStartupMirror(withField(field, value)).status, 'unreadable', `${field}: ${String(value)}`);
    }
  });

  it('refuses unknown fields, missing fields, and text that is not a JSON object', () => {
    for (const text of [
      JSON.stringify({ ...MIRROR, extra: true }),
      JSON.stringify({ v: STARTUP_MIRROR_FORMAT, theme: 'dark' }),
      '{"v":1',
      '[1]',
      '"text"',
      'null',
      '',
    ]) {
      assert.equal(decodeStartupMirror(text).status, 'unreadable', text);
    }
  });

  it('reads a mirror up to the length limit, and refuses one longer', () => {
    const text = encodeStartupMirror(MIRROR);
    const limit = PRODUCTION_LIMITS.startupMirrorMaxChars;
    const atLimit = text + ' '.repeat(limit - text.length);
    assert.equal(atLimit.length, limit);
    assert.equal(decodeStartupMirror(atLimit).status, 'read');
    assert.equal(decodeStartupMirror(`${atLimit} `).status, 'unreadable');
  });
});
