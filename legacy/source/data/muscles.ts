import type { LiftMetricKey, MuscleGroup, ParentCategory } from '../types.ts';

export const GROUPS: Record<MuscleGroup, string> = {
  Chest: '#ff5a36',
  Back: '#3b82f6',
  Trapezius: '#eab308',
  Shoulders: '#a855f7',
  Biceps: '#f5a30a',
  Triceps: '#ec4899',
  Forearms: '#e879f9',
  Abs: '#06b6d4',
  Quads: '#22c55e',
  Hamstrings: '#14b8a6',
  Glutes: '#f43f5e',
  Calves: '#84cc16',
};

export const GROUP_NAMES: readonly MuscleGroup[] = [
  'Chest',
  'Back',
  'Trapezius',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Abs',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
];

export const PARENT: Record<ParentCategory, readonly MuscleGroup[]> = {
  'Upper body': ['Chest', 'Back', 'Trapezius', 'Shoulders', 'Biceps', 'Triceps', 'Forearms'],
  Core: ['Abs'],
  Legs: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
};

export const PARENT_ENTRIES: readonly (readonly [ParentCategory, readonly MuscleGroup[]])[] = [
  ['Upper body', PARENT['Upper body']],
  ['Core', PARENT.Core],
  ['Legs', PARENT.Legs],
];

export const PAR: Record<MuscleGroup, ParentCategory> = {
  Chest: 'Upper body',
  Back: 'Upper body',
  Trapezius: 'Upper body',
  Shoulders: 'Upper body',
  Biceps: 'Upper body',
  Triceps: 'Upper body',
  Forearms: 'Upper body',
  Abs: 'Core',
  Quads: 'Legs',
  Hamstrings: 'Legs',
  Glutes: 'Legs',
  Calves: 'Legs',
};

export const LEG: Record<string, MuscleGroup> = {
  Legs: 'Quads',
  Arms: 'Biceps',
  Core: 'Abs',
};

export const METRICS: Record<LiftMetricKey, string> = {
  top: 'Weight',
  vol: 'Volume',
  orm: 'Est. 1RM',
};

export const METRIC_KEYS: readonly LiftMetricKey[] = ['top', 'vol', 'orm'];

export const DN: readonly string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function isMuscleGroup(value: string): value is MuscleGroup {
  return Object.hasOwn(GROUPS, value);
}

export function groupColor(group: string, fallback = '#6d5efc'): string {
  return isMuscleGroup(group) ? GROUPS[group] : fallback;
}
