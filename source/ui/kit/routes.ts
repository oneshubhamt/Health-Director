/**
 * Routes: which screen an address names, and whether the person's presentation reaches it (PLAN §5).
 *
 * An address is a hash, `#/today` or `#/settings`, so every route is the one page the host serves and
 * the service worker caches, and the browser's back and forward move between screens with no help.
 * The tab bar is made of links to these addresses. What the presentation does not reach goes home:
 * an old link, a mistyped address, or a screen left behind when the person moved to another
 * presentation.
 */

import { PLACE_IDS, type PlaceId } from '../../domain/presentation.ts';
import { isOneOf } from '../../domain/choices.ts';

/** Every screen: the places a tab bar can hold, and settings, which every presentation reaches. */
export const SCREEN_IDS = [...PLACE_IDS, 'settings'] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];

/** What routing needs to know of a presentation. */
export interface Reach {
  readonly places: readonly PlaceId[];
}

const PREFIX = '#/';

/** The address of a screen. */
export function hashOf(screen: ScreenId): string {
  return `${PREFIX}${screen}`;
}

/** The screen an address names, or `null` for anything else. */
export function screenOf(hash: string): ScreenId | null {
  if (!hash.startsWith(PREFIX)) return null;
  const name = hash.slice(PREFIX.length);
  return isOneOf(SCREEN_IDS, name) ? name : null;
}

/** Where the presentation starts: its first place, or Today where it has no tab bar. */
export function homeOf(reach: Reach): ScreenId {
  return reach.places[0] ?? 'today';
}

/** The screens a presentation reaches: its places, Today (every presentation has a day), and settings. */
export function reachable(reach: Reach): readonly ScreenId[] {
  const screens: ScreenId[] = [...reach.places];
  if (!screens.includes('today')) screens.unshift('today');
  screens.push('settings');
  return screens;
}

export interface Resolved {
  readonly screen: ScreenId;
  /** Whether the address must be replaced by the screen's own, because it named something else. */
  readonly replace: boolean;
}

/** The screen to show for an address: the one it names if the presentation reaches it, else home. */
export function resolve(hash: string, reach: Reach): Resolved {
  const named = screenOf(hash);
  if (named !== null && reachable(reach).includes(named)) return { screen: named, replace: false };
  return { screen: homeOf(reach), replace: true };
}

/** The tab marked as the current one: the screen's own, or More for settings where the tab bar has it. */
export function tabFor(screen: ScreenId, reach: Reach): PlaceId | null {
  if (screen === 'settings') return reach.places.includes('more') ? 'more' : null;
  return reach.places.includes(screen) ? screen : null;
}

/** Where settings' Back leads: More where the presentation has it, else home. */
export function backFromSettings(reach: Reach): ScreenId {
  return reach.places.includes('more') ? 'more' : homeOf(reach);
}
