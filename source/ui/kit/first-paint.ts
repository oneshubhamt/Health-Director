/**
 * Puts the first paint onto the page's root element, and reads it back.
 *
 * The early boot script applies it; the app reads it back at start-up. The root element carries:
 * `lang`, `data-theme`, `data-presentation` (absent on first run), `data-profile-scope` (absent on
 * first run), `data-mirror` (what reading the mirror found) and the `--scale` custom property.
 * What is read back is checked again, since anything on the page could have changed it.
 */

import {
  LANGUAGES,
  PRESENTATION_IDS,
  THEMES,
  isOneOf,
} from '../../domain/choices.ts';
import { isProfileId } from '../../domain/profile-id.ts';
import { MIRROR_STATUSES } from '../../domain/startup-mirror.ts';
import { clampScale, firstRunPaint, type FirstPaint } from '../../core/first-paint.ts';

const SCALE_PROPERTY = '--scale';

export function applyFirstPaint(root: HTMLElement, paint: FirstPaint): void {
  root.lang = paint.lang;
  root.dataset['theme'] = paint.theme;
  root.dataset['mirror'] = paint.mirror;
  root.style.setProperty(SCALE_PROPERTY, String(paint.scale));
  if (paint.presentation === null) root.removeAttribute('data-presentation');
  else root.dataset['presentation'] = paint.presentation;
  if (paint.profileScope === null) root.removeAttribute('data-profile-scope');
  else root.dataset['profileScope'] = paint.profileScope;
}

export function readFirstPaint(root: HTMLElement): FirstPaint {
  const mirror = root.dataset['mirror'];
  const fallback = firstRunPaint(isOneOf(MIRROR_STATUSES, mirror) ? mirror : 'absent');
  const theme = root.dataset['theme'];
  const presentation = root.dataset['presentation'];
  const profileScope = root.dataset['profileScope'];
  const scale = Number.parseFloat(root.style.getPropertyValue(SCALE_PROPERTY));
  return {
    lang: isOneOf(LANGUAGES, root.lang) ? root.lang : fallback.lang,
    theme: isOneOf(THEMES, theme) ? theme : fallback.theme,
    scale: Number.isNaN(scale) ? fallback.scale : clampScale(scale),
    presentation: isOneOf(PRESENTATION_IDS, presentation) ? presentation : null,
    profileScope: isProfileId(profileScope) ? profileScope : null,
    mirror: fallback.mirror,
  };
}
