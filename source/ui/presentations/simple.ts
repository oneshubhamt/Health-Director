/**
 * Simple · सरल, for the owner's mother (PLAN §6): one scrolling day of big cards, the strip of her day
 * above them, very large text, no tab bar, no numbers, no settings in sight. Settings sit behind the For
 * family door at the very bottom. Every word it shows is a `simple.` label, held to the word limit.
 * Cheer is Lively; confetti only when the whole day is kept (DECISIONS, 1 Dec 2026).
 */

import { RULES } from '../../core/rules.ts';
import type { Preset } from './preset.ts';

export const SIMPLE: Preset = {
  id: 'simple',
  name: 'presentation.simple',
  line: 'presentation.simple.line',
  icon: 'simple',
  scale: RULES.simpleScale,
  places: [],
  labels: {},
  todayHeading: 'simple.today',
  today: ['day-strip', 'day-cards'],
  numbers: 'none',
  cheer: 'lively',
  input: { stepper: false, quickLog: false, voice: false },
};
