/**
 * Everything, for the owner (PLAN §8): Today (the slots, the due one leading; the workout cockpit; a
 * nutrient summary), Food, Training (the Gym screens), Body and More. Every number shown.
 */

import { RULES } from '../../core/rules.ts';
import type { Preset } from './preset.ts';

export const EVERYTHING: Preset = {
  id: 'everything',
  name: 'presentation.everything',
  line: 'presentation.everything.line',
  icon: 'everything',
  scale: RULES.textScaleMin,
  places: ['today', 'food', 'training', 'body', 'more'],
  labels: {},
  today: ['slots', 'workout', 'nutrients'],
  numbers: 'full',
  cheer: 'lively',
  input: { stepper: true, quickLog: true, voice: true },
};
