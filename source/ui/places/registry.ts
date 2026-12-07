/**
 * Every screen, registered once (PLAN §5): its name, its tab icon, the data it needs, and how to load it.
 * Presentations name screens by id; each screen's code is its own chunk, fetched the first time it is
 * opened (BUILD §2), so a presentation never loads the screens it does not show.
 */

import type { SectionId } from '../../domain/presentation.ts';
import type { IconName } from '../kit/icons.ts';
import type { ScreenId } from '../kit/routes.ts';
import type { TextKey } from '../kit/words/words.ts';
import type { Preset } from '../presentations/preset.ts';
import type { Screen, StoreNeed } from './screen.ts';
import { SECTIONS } from './sections.ts';

export interface ScreenEntry {
  readonly label: TextKey;
  readonly icon: IconName;
  readonly needs: readonly StoreNeed[];
  readonly load: () => Promise<Screen>;
}

export const SCREENS: { readonly [K in ScreenId]: ScreenEntry } = {
  today: {
    label: 'place.today',
    icon: 'today',
    // Today needs what its sections need (`needsOf`).
    needs: ['settings'],
    load: async () => (await import('./today.ts')).today,
  },
  food: {
    label: 'place.food',
    icon: 'food',
    needs: ['records', 'facts'],
    load: async () => (await import('./food.ts')).food,
  },
  training: {
    label: 'place.training',
    icon: 'training',
    needs: ['records', 'facts'],
    load: async () => (await import('./training.ts')).training,
  },
  body: {
    label: 'place.body',
    icon: 'body',
    needs: ['facts'],
    load: async () => (await import('./body.ts')).body,
  },
  more: {
    label: 'place.more',
    icon: 'more',
    needs: [],
    load: async () => (await import('./more.ts')).more,
  },
  settings: {
    label: 'settings.title',
    icon: 'settings',
    needs: ['settings'],
    load: async () => (await import('./settings.ts')).settings,
  },
};

/** What a screen needs: its own needs, and for Today those of the sections the presentation shows. */
export function needsOf(screen: ScreenId, today: readonly SectionId[]): readonly StoreNeed[] {
  const needs = new Set<StoreNeed>(SCREENS[screen].needs);
  if (screen === 'today') for (const section of today) for (const need of SECTIONS[section].needs) needs.add(need);
  return [...needs];
}

/** A screen's name in a presentation: the preset's own name for it, else the screen's. */
export function labelOf(screen: ScreenId, preset: Preset): TextKey {
  return (screen === 'settings' ? undefined : preset.labels[screen]) ?? SCREENS[screen].label;
}
