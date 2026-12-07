import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { makeDeviceId } from './device-id.ts';
import { stampRev } from './envelope.ts';
import { completeSettings, readSetting, SETTING_KEYS, SETTINGS, settingValue, type SettingEntry } from './settings.ts';
import { timeZoneOf } from './time.ts';

const DEVICE = makeDeviceId({ type: 'android', browser: 'chrome' }, Temporal.Instant.from('2026-12-07T05:30:00Z'), '0a1b2c3d');
const STAMP = { kind: 'setting', v: 1, at: '2026-12-07T05:30:00.000Z', rev: stampRev(null, DEVICE, 1) } as const;

describe('settings', () => {
  it('list every setting once, each with its codec and format', () => {
    assert.deepEqual([...SETTING_KEYS].sort(), Object.keys(SETTINGS).sort());
    assert.deepEqual(FORMAT_LEDGER.kinds.setting, { current: 1, readable: [1] });
  });

  it('round-trip each setting, and refuse a value of another setting', () => {
    const values = { theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', timeZone: 'Asia/Kolkata' } as const;
    for (const key of SETTING_KEYS) {
      const raw = { id: key, ...STAMP, value: values[key] };
      const reading = readSetting(key, raw);
      assert.ok(reading.status === 'read', key);
      assert.deepEqual(reading.entry, raw);
    }
    for (const [key, value] of [['theme', 'sepia'], ['lang', 'fr'], ['scale', 0], ['scale', Number.NaN], ['presentation', 'care'], ['timeZone', 'Mars/Olympus']] as const) {
      const reading = readSetting(key, { id: key, ...STAMP, value });
      assert.ok(reading.status === 'held' && reading.held.problem?.path === `setting.${key}.value`, `${key}: ${String(value)}`);
    }
    const misfiled = readSetting('theme', { id: 'lang', ...STAMP, value: 'hi' });
    assert.ok(misfiled.status === 'held');
  });

  it('hold a setting in a newer format', () => {
    const reading = readSetting('theme', { id: 'theme', ...STAMP, v: 2, value: { mode: 'sepia' } });
    assert.ok(reading.status === 'held' && reading.held.why === 'newer-format');
  });

  it('give every value or none: nothing is filled in by guessing', () => {
    const entries: SettingEntry[] = [];
    const values = { theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', timeZone: timeZoneOf('Asia/Kolkata') } as const;
    for (const key of SETTING_KEYS) {
      const reading = readSetting(key, { id: key, ...STAMP, value: values[key] });
      assert.ok(reading.status === 'read');
      entries.push(reading.entry);
    }
    assert.deepEqual(completeSettings(entries), values);
    assert.equal(completeSettings(entries.filter((entry) => entry.id !== 'scale')), null);
    assert.equal(settingValue(entries, 'lang'), 'hi');
  });
});
