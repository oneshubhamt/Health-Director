/**
 * Gym, for the owner's friend (PLAN §7): the same screens as today's app (Today, Lifts, Body, More), in
 * the new look. Today leads with the workout cockpit, then the muscle map and the weekly plan by muscle.
 * Cheer is Lively, as today.
 */

import { RULES } from '../../core/rules.ts';
import type { Preset } from './preset.ts';

export const GYM: Preset = {
  id: 'gym',
  name: 'presentation.gym',
  line: 'presentation.gym.line',
  icon: 'training',
  scale: RULES.textScaleMin,
  places: ['today', 'training', 'body', 'more'],
  labels: { training: 'place.lifts' },
  today: ['workout', 'muscle-map', 'week-plan'],
  numbers: 'full',
  cheer: 'lively',
  input: { stepper: true, quickLog: true, voice: true },
};
