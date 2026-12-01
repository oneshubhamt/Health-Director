import { LIBL } from '../data/exercises.ts';
import { LEG } from '../data/muscles.ts';
import type { AppState, ExerciseData } from '../types.ts';

export const KEY = 'platelog.v1';

export function createDefaultState(): AppState {
  return {
    ex: {},
    plan: {},
    body: [],
    unit: 'kg',
    rest: 90,
    theme: 'auto',
  };
}

export function normalizeExercises(ex: Record<string, ExerciseData>): void {
  Object.keys(ex).forEach((name) => {
    const entry = ex[name];
    if (!entry) return;
    const found = LIBL.find((x) => x[0] === name);
    entry.g = found ? found[1] : (LEG[entry.g] ?? entry.g);
  });
}

export function loadState(): AppState {
  const state = createDefaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.assign(state, parsed);
      }
    }
  } catch {
    // Keep default state when localStorage is unavailable or corrupt.
  }
  state.ex = state.ex || {};
  state.plan = state.plan || {};
  state.body = state.body || [];
  normalizeExercises(state.ex);
  return state;
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function parseBackupState(raw: string): AppState {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup payload');
  }
  const rec = parsed as { ex?: unknown };
  if (!rec.ex || typeof rec.ex !== 'object' || Array.isArray(rec.ex)) {
    throw new Error('Invalid backup exercises');
  }
  const restored = Object.assign(createDefaultState(), parsed as Partial<AppState>);
  restored.plan = restored.plan || {};
  restored.body = restored.body || [];
  return restored;
}
