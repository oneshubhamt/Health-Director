/**
 * What a presentation is (PLAN §5): plain data saying which places appear and in what order, what Today
 * shows, how many numbers appear, the Cheer level, the ways to log, and the text size it is given. There
 * is one look for every presentation. The presets themselves are data in `ui/presentations/`.
 *
 * The person's language and theme are their own settings, chosen at first run and in settings; a
 * presentation does not carry them. Choosing a presentation sets the text size to its `scale`, which the
 * person can then change.
 */

import type { PresentationId } from './choices.ts';

/** The places a tab bar can hold (PLAN §7–8; BUILD §1, `ui/places/`). */
export const PLACE_IDS = ['today', 'food', 'training', 'body', 'more'] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

/**
 * The sections Today can show (PLAN §6–8), registered once in `ui/places/`; each presentation names the
 * ones it shows, in order.
 *
 * - `day-strip`: the day as a strip of slots, each filling as it is kept (Simple).
 * - `day-cards`: one scrolling day of big cards, the one due now drawn large (Simple).
 * - `slots`: the day's slots, the one due now leading (Everything).
 * - `workout`: the workout cockpit: stepper, repeat last set, quick log, voice, finishing (Gym, Everything).
 * - `muscle-map`: the front and back muscle map (Gym).
 * - `week-plan`: the weekly plan by muscle (Gym).
 * - `nutrients`: the nutrient summary for the day and the week (Everything).
 */
export const SECTION_IDS = ['day-strip', 'day-cards', 'slots', 'workout', 'muscle-map', 'week-plan', 'nutrients'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** How many numbers appear: none (Simple), a few, or all. */
export const NUMBER_LEVELS = ['none', 'simple', 'full'] as const;
export type NumberLevel = (typeof NUMBER_LEVELS)[number];

/** Celebration: the streak flame, confetti and the PR banner (DECISIONS, 1 Dec 2026: Lively by default for everyone). */
export const CHEER_LEVELS = ['off', 'gentle', 'lively'] as const;
export type CheerLevel = (typeof CHEER_LEVELS)[number];

/** The ways a set or an amount can be logged. */
export interface InputWays {
  readonly stepper: boolean;
  readonly quickLog: boolean;
  readonly voice: boolean;
}

export interface Presentation {
  readonly id: PresentationId;
  /** The text and touch size this presentation is given when chosen. */
  readonly scale: number;
  /** The tab bar, in order; empty means no tab bar (Simple), and the For family door leads to settings. */
  readonly places: readonly PlaceId[];
  /** What Today shows, in order. */
  readonly today: readonly SectionId[];
  readonly numbers: NumberLevel;
  readonly cheer: CheerLevel;
  readonly input: InputWays;
}
