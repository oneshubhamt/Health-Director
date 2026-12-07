/**
 * Settings: one entry per setting, in the person's `settings` store (DATA §1–2). A setting travels
 * with the person (Ayana's "travelling settings": per key, so two devices changing different settings
 * never collide), and carries the envelope like any record: its id is its key.
 *
 * Package 1.2 stores the five settings the first paint and the 04:00 day rest on; package 1.3's
 * settings screen changes four of them. A person's changes to their presentation (a screen added,
 * the Cheer level, how many numbers) join with the screens and features they change, as new keys.
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { LANGUAGES, PRESENTATION_IDS, THEMES, isOneOf } from './choices.ts';
import { fail, guarded, isPlainObject, oneOf, succeed, within, type Codec, type Decoded, type Decoding } from './codec.ts';
import { REV_CODEC, type Envelope } from './envelope.ts';
import { readEntry, type Reading, type SyncShape } from './kinds.ts';
import { ISO_INSTANT_CODEC, TIME_ZONE_CODEC } from './time.ts';

/**
 * A text and touch size, as a multiple of the design's base size: any positive finite number. The rules
 * decide what is drawn (`RULES.textScaleMin`–`textScaleMax`, applied by `core/`); the codec keeps only
 * what could never be a size.
 */
const SCALE_CODEC = guarded(
  (value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0,
  'is not a positive number',
);

/** Each setting and the codec of its value. */
export const SETTINGS = {
  theme: oneOf(THEMES),
  lang: oneOf(LANGUAGES),
  scale: SCALE_CODEC,
  presentation: oneOf(PRESENTATION_IDS),
  /** Filled in from the device when the profile is made; the day runs from 04:00 to 04:00 in it (PLAN §9). */
  timeZone: TIME_ZONE_CODEC,
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValues = { readonly [K in SettingKey]: Decoded<(typeof SETTINGS)[K]> };

export const SETTING_KEYS = ['theme', 'lang', 'scale', 'presentation', 'timeZone'] as const satisfies readonly SettingKey[];

const CODECS: { readonly [K in SettingKey]: Codec<SettingValues[K]> } = SETTINGS;

export function isSettingKey(value: unknown): value is SettingKey {
  return isOneOf(SETTING_KEYS, value);
}

/** The codec of one setting's value. */
export function settingCodec<K extends SettingKey>(key: K): Codec<SettingValues[K]> {
  return CODECS[key];
}

export const SETTING_FORMAT = FORMAT_LEDGER.kinds.setting;

/** A stored setting. */
export interface SettingEntry<K extends SettingKey = SettingKey> extends Envelope {
  readonly id: K;
  readonly kind: 'setting';
  readonly value: SettingValues[K];
}

/** Settings travel per key; the later change wins; a setting is never deleted, only changed. */
export const SETTING_SYNC: SyncShape = {
  key: 'id',
  fingerprint: 'fields',
  shard: 'single',
  conflict: 'laterWins',
  tombstones: false,
  send: 'settle',
};

const SETTING_FIELDS = ['id', 'kind', 'v', 'at', 'rev', 'value'] as const;

/** The codec of a whole stored setting under `key`. */
export function settingEntryCodec<K extends SettingKey>(key: K): Codec<SettingEntry<K>> {
  const valueCodec = settingCodec(key);
  return {
    decode: (raw, path): Decoding<SettingEntry<K>> => {
      if (!isPlainObject(raw)) return fail(path, 'is not an object');
      for (const field of Object.keys(raw)) {
        if (!isOneOf(SETTING_FIELDS, field)) return fail(within(path, field), 'is not a known field');
      }
      for (const field of SETTING_FIELDS) {
        if (!Object.hasOwn(raw, field)) return fail(within(path, field), 'is missing');
      }
      if (raw['id'] !== key) return fail(within(path, 'id'), `is not ${key}`);
      if (raw['kind'] !== 'setting') return fail(within(path, 'kind'), 'is not setting');
      if (raw['v'] !== SETTING_FORMAT.current) return fail(within(path, 'v'), `is not format ${String(SETTING_FORMAT.current)}`);
      const at = ISO_INSTANT_CODEC.decode(raw['at'], within(path, 'at'));
      if (!at.ok) return at;
      const rev = REV_CODEC.decode(raw['rev'], within(path, 'rev'));
      if (!rev.ok) return rev;
      const value = valueCodec.decode(raw['value'], within(path, 'value'));
      if (!value.ok) return value;
      return succeed({ id: key, kind: 'setting', v: SETTING_FORMAT.current, at: at.value, rev: rev.value, value: value.value });
    },
  };
}

/** Reads a stored setting of a known key: held if it is in a newer format or cannot be read. */
export function readSetting<K extends SettingKey>(key: K, raw: unknown): Reading<SettingEntry<K>> {
  return readEntry(SETTING_FORMAT, settingEntryCodec(key), raw, `setting.${key}`);
}

/** Whether a stored setting is the one under `key`. */
export function isSettingFor<K extends SettingKey>(entry: SettingEntry, key: K): entry is SettingEntry<K> {
  return entry.id === key;
}

/** The value stored under `key`, if it is there. */
export function settingValue<K extends SettingKey>(entries: readonly SettingEntry[], key: K): SettingValues[K] | undefined {
  for (const entry of entries) if (isSettingFor(entry, key)) return entry.value;
  return undefined;
}

/** Every setting's value, or `null` if any is missing: nothing is filled in by guessing. */
export function completeSettings(entries: readonly SettingEntry[]): SettingValues | null {
  const theme = settingValue(entries, 'theme');
  const lang = settingValue(entries, 'lang');
  const scale = settingValue(entries, 'scale');
  const presentation = settingValue(entries, 'presentation');
  const timeZone = settingValue(entries, 'timeZone');
  if (theme === undefined || lang === undefined || scale === undefined || presentation === undefined || timeZone === undefined) {
    return null;
  }
  return { theme, lang, scale, presentation, timeZone };
}
