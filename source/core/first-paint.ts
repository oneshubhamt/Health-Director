/**
 * What the first paint looks like, worked out from the startup mirror (BUILD §2, DATA §2).
 *
 * The early boot script applies this before any storage is opened, so the page appears in the
 * person's language, theme and size at once. Without a usable mirror (first run, cleared storage,
 * a newer version's mirror) the page starts from the first-run defaults.
 */

import type { Language, PresentationId, Theme } from '../domain/choices.ts';
import type { SettingValues } from '../domain/settings.ts';
import type { ProfileId } from '../domain/profile-id.ts';
import type { MirrorReading, MirrorStatus } from '../domain/startup-mirror.ts';
import { RULES } from './rules.ts';

export interface FirstPaint {
  readonly lang: Language;
  readonly theme: Theme;
  readonly scale: number;
  /** `null` until someone has chosen a presentation (first run). */
  readonly presentation: PresentationId | null;
  /**
   * The active profile's storage scope, a hint until IndexedDB confirms it. `null` whenever the mirror
   * gives none (absent, unreadable, newer or unavailable): no profile is guessed, and the device's
   * database decides (package 1.2).
   */
  readonly profileScope: ProfileId | null;
  /** What reading the mirror found, kept for diagnostics. */
  readonly mirror: MirrorStatus;
}

/** Before first run there are no choices: English, the device's theme, the base size. */
export function firstRunPaint(mirror: MirrorStatus): FirstPaint {
  return {
    lang: 'en',
    theme: 'auto',
    scale: RULES.textScaleMin,
    presentation: null,
    profileScope: null,
    mirror,
  };
}

/** Keeps a scale within the rules' bounds; anything that is not a finite number becomes the base size. */
export function clampScale(scale: number): number {
  if (!Number.isFinite(scale)) return RULES.textScaleMin;
  return Math.min(RULES.textScaleMax, Math.max(RULES.textScaleMin, scale));
}

export function planFirstPaint(reading: MirrorReading): FirstPaint {
  if (reading.status !== 'read') return firstRunPaint(reading.status);
  const { mirror } = reading;
  return {
    lang: mirror.lang,
    theme: mirror.theme,
    scale: clampScale(mirror.scale),
    presentation: mirror.presentation,
    profileScope: mirror.profile,
    mirror: 'read',
  };
}

/**
 * The page as the truth says it should look: the person's settings, read from their database, and the
 * active profile. Start-up applies it over the first paint, which came from the mirror.
 */
export function paintFromSettings(settings: SettingValues, profile: ProfileId, mirror: MirrorStatus): FirstPaint {
  return {
    lang: settings.lang,
    theme: settings.theme,
    scale: clampScale(settings.scale),
    presentation: settings.presentation,
    profileScope: profile,
    mirror,
  };
}

/**
 * The text size one step smaller (`-1`) or larger (`1`) than `scale`, on the rules' steps
 * (`RULES.textScaleStep`) and within their bounds. A size between steps moves to the next step.
 */
export function stepScale(scale: number, direction: -1 | 1): number {
  const step = RULES.textScaleStep;
  const from = clampScale(scale) / step;
  const next = (direction === 1 ? Math.floor(from + 1e-9) + 1 : Math.ceil(from - 1e-9) - 1) * step;
  return clampScale(next);
}
