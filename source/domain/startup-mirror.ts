/**
 * The startup mirror: a disposable copy of five choices, kept in localStorage so the first paint has
 * no flash (DATA §2, BUILD §2).
 *
 * It is never the truth. IndexedDB is; package 1.2 repairs the mirror from it. A mirror is used whole
 * or not at all: anything malformed, unknown or too long is ignored, and a mirror written by a newer
 * version is left untouched.
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import {
  LANGUAGES,
  PRESENTATION_IDS,
  THEMES,
  isOneOf,
  type Language,
  type PresentationId,
  type Theme,
} from './choices.ts';

/** The format this version writes and reads, from the format ledger. */
export const STARTUP_MIRROR_FORMAT = FORMAT_LEDGER.startupMirror.current;

/** What a profile id starts with (PLAN §5: `prof_<name>_<time>_<random>`). */
const PROFILE_ID_PATTERN = /^prof_\S+$/u;

export interface StartupMirror {
  readonly v: typeof STARTUP_MIRROR_FORMAT;
  readonly theme: Theme;
  readonly lang: Language;
  /** Text and touch size, as a multiple of the design's base size. */
  readonly scale: number;
  readonly presentation: PresentationId;
  /** The active profile's id, which is also its storage scope. */
  readonly profile: string;
}

const FIELDS = ['v', 'theme', 'lang', 'scale', 'presentation', 'profile'] as const;

/** What reading the mirror found. Only `read` carries a mirror to use. */
export type MirrorReading =
  | { readonly status: 'absent' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'unreadable'; readonly why: string }
  | { readonly status: 'newer'; readonly v: number }
  | { readonly status: 'read'; readonly mirror: StartupMirror };

export type MirrorStatus = MirrorReading['status'];

export const MIRROR_STATUSES = [
  'absent',
  'unavailable',
  'unreadable',
  'newer',
  'read',
] as const satisfies readonly MirrorStatus[];

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unreadable(why: string): MirrorReading {
  return { status: 'unreadable', why };
}

/** Decodes the mirror's stored text. `null` means nothing is stored. */
export function decodeStartupMirror(raw: string | null): MirrorReading {
  if (raw === null) return { status: 'absent' };
  if (raw.length > PRODUCTION_LIMITS.startupMirrorMaxChars) return unreadable('too long');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return unreadable('not JSON');
  }
  if (!isRecord(parsed)) return unreadable('not an object');

  const v = parsed['v'];
  if (typeof v !== 'number' || !Number.isInteger(v)) return unreadable('no format number');
  if (v > STARTUP_MIRROR_FORMAT) return { status: 'newer', v };
  if (v !== STARTUP_MIRROR_FORMAT) return unreadable('unknown format');

  const extra = Object.keys(parsed).filter((key) => !isOneOf(FIELDS, key));
  if (extra.length > 0) return unreadable('unknown fields');

  const theme = parsed['theme'];
  const lang = parsed['lang'];
  const scale = parsed['scale'];
  const presentation = parsed['presentation'];
  const profile = parsed['profile'];
  if (!isOneOf(THEMES, theme)) return unreadable('theme');
  if (!isOneOf(LANGUAGES, lang)) return unreadable('lang');
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) return unreadable('scale');
  if (!isOneOf(PRESENTATION_IDS, presentation)) return unreadable('presentation');
  if (typeof profile !== 'string' || !PROFILE_ID_PATTERN.test(profile)) return unreadable('profile');

  return {
    status: 'read',
    mirror: { v: STARTUP_MIRROR_FORMAT, theme, lang, scale, presentation, profile },
  };
}

/** Encodes a mirror for storage. Its fields are written in a fixed order. */
export function encodeStartupMirror(mirror: StartupMirror): string {
  return JSON.stringify({
    v: mirror.v,
    theme: mirror.theme,
    lang: mirror.lang,
    scale: mirror.scale,
    presentation: mirror.presentation,
    profile: mirror.profile,
  });
}
