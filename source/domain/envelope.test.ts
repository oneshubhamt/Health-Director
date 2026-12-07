import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeDevice, makeDeviceId } from './device-id.ts';
import { isEntryId, REV_CODEC, sameRev, stampRev } from './envelope.ts';

const AT = Temporal.Instant.from('2026-12-07T05:30:00Z');
const PHONE = makeDeviceId({ type: 'iphone', browser: 'safari' }, AT, '3f9c2b1e');
const LAPTOP = makeDeviceId({ type: 'mac', browser: 'chrome' }, AT, '0a1b2c3d');

describe('the version vector', () => {
  it("sets the changing device's own entry and keeps the others", () => {
    const first = stampRev(null, PHONE, 7);
    assert.deepEqual(first, { [PHONE]: 7 });
    const second = stampRev(first, LAPTOP, 3);
    assert.deepEqual(second, { [LAPTOP]: 3, [PHONE]: 7 });
    assert.deepEqual(stampRev(second, PHONE, 9), { [LAPTOP]: 3, [PHONE]: 9 });
    assert.deepEqual(Object.keys(stampRev(second, PHONE, 9)), [LAPTOP, PHONE].sort(), 'keys sorted, one text per vector');
  });

  it('compares by device and counter, whatever the order of keys', () => {
    assert.ok(sameRev({ [PHONE]: 7, [LAPTOP]: 3 }, { [LAPTOP]: 3, [PHONE]: 7 }));
    assert.ok(!sameRev({ [PHONE]: 7 }, { [PHONE]: 8 }));
    assert.ok(!sameRev({ [PHONE]: 7 }, { [PHONE]: 7, [LAPTOP]: 1 }));
  });

  it('is refused when it is empty, keyed by anything but a device id, or holds a counter below 1', () => {
    for (const value of [{}, { someone: 1 }, { [PHONE]: 0 }, { [PHONE]: 1.5 }, { [PHONE]: '1' }, [], null]) {
      assert.ok(!REV_CODEC.decode(value, 'rev').ok, JSON.stringify(value));
    }
    const decoded = REV_CODEC.decode({ [PHONE]: 7, [LAPTOP]: 3 }, 'rev');
    assert.ok(decoded.ok);
    assert.deepEqual(Object.keys(decoded.value), [LAPTOP, PHONE].sort());
  });

  it('never repeats a key it refuses, which could carry a name', () => {
    const decoded = REV_CODEC.decode({ prof_maa: 1 }, 'rev');
    assert.ok(!decoded.ok);
    assert.ok(!decoded.problem.path.includes('maa'));
  });
});

describe('entry ids', () => {
  it('are version 4 UUIDs in lowercase', () => {
    assert.ok(isEntryId(crypto.randomUUID()));
    assert.ok(!isEntryId('00000000-0000-0000-0000-000000000000'));
    assert.ok(!isEntryId(crypto.randomUUID().toUpperCase()));
  });
});

describe('device ids', () => {
  it('say what the device is', () => {
    const cases = [
      ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1', 'iPhone', 5, 'iphone', 'safari'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15', 'MacIntel', 5, 'ipad', 'safari'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15', 'MacIntel', 0, 'mac', 'safari'],
      ['Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36', 'Linux armv81', 5, 'android', 'chrome'],
      ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142.0 Safari/537.36 Edg/142.0', 'Win32', 0, 'windows', 'edge'],
      ['Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0', 'Linux x86_64', 0, 'linux', 'firefox'],
      ['Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36', 'Linux', 5, 'android', 'samsung'],
      ['', '', 0, 'device', 'browser'],
    ] as const;
    for (const [userAgent, platform, maxTouchPoints, type, browser] of cases) {
      assert.deepEqual(describeDevice({ userAgent, platform, maxTouchPoints }), { type, browser }, userAgent);
    }
  });

  it('take their exact form, and refuse a moment before 1970 or a random part that is not eight hex digits', () => {
    assert.match(PHONE, /^inst_iphone_safari_[a-z0-9]{6,12}_3f9c2b1e$/u);
    assert.throws(() => makeDeviceId({ type: 'iphone', browser: 'safari' }, Temporal.Instant.from('1969-12-31T00:00:00Z'), '3f9c2b1e'), RangeError);
    assert.throws(() => makeDeviceId({ type: 'iphone', browser: 'safari' }, AT, 'XYZ'), RangeError);
  });
});
