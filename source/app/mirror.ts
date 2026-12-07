/**
 * The startup mirror, worked out from the truth: the person's settings in their database and the
 * active profile on the device (DATA §2). The app writes it; only the early boot script reads it.
 */

import type { ProfileId } from '../domain/profile-id.ts';
import type { SettingValues } from '../domain/settings.ts';
import { STARTUP_MIRROR_FORMAT, type StartupMirror } from '../domain/startup-mirror.ts';

export function mirrorFrom(settings: SettingValues, profile: ProfileId): StartupMirror {
  return {
    v: STARTUP_MIRROR_FORMAT,
    theme: settings.theme,
    lang: settings.lang,
    scale: settings.scale,
    presentation: settings.presentation,
    profile,
  };
}
