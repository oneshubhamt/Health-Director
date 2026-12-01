import { LIBL } from '../data/exercises.ts';
import { today, tIdx } from './format.ts';
import { loadState, saveState } from './storage.ts';
import type {
  AppState,
  BodyMetricKey,
  ChartInstance,
  EditTarget,
  LiftMetricKey,
  MapMode,
  MapView,
  MuscleGroup,
  NavTab,
  WorkoutLog,
} from '../types.ts';

export interface AppRuntime {
  S: AppState;
  NAMES: string[];
  metric: Record<string, LiftMetricKey>;
  chL: ChartInstance[];
  chB: ChartInstance[];
  chM: ChartInstance[];
  armed: number | null;
  tt: ReturnType<typeof setTimeout> | undefined;
  selDay: number;
  bm: BodyMetricKey;
  tab: NavTab;
  tEnd: number;
  ti: ReturnType<typeof setInterval> | undefined;
  pg: string;
  lg: string;
  cn: string;
  tw: number;
  tr: number;
  fx: number;
  mv: MapView;
  mm: MapMode;
  RG: MuscleGroup[];
  ed: EditTarget | null;
  mgc: MuscleGroup | null;
  FIN: string;
  openC: Set<string>;
}

export function createAppRuntime(): AppRuntime {
  const S = loadState();
  return {
    S,
    NAMES: Object.keys(S.ex),
    metric: {},
    chL: [],
    chB: [],
    chM: [],
    armed: null,
    tt: undefined,
    selDay: tIdx(),
    bm: 'bw',
    tab: 'today',
    tEnd: 0,
    ti: undefined,
    pg: '',
    lg: '',
    cn: '',
    tw: 0,
    tr: 8,
    fx: 0,
    mv: 'F',
    mm: 'vol',
    RG: [],
    ed: null,
    mgc: null,
    FIN: '',
    openC: new Set<string>(),
  };
}

export function save(rt: AppRuntime): void {
  saveState(rt.S);
}

export function gOf(S: AppState, name: string): string {
  return S.ex[name]?.g ?? LIBL.find((x) => x[0] === name)?.[1] ?? '';
}

export function allLogs(S: AppState): WorkoutLog[] {
  return Object.values(S.ex).flatMap((e) => e.logs);
}

export function wsOn(S: AppState): boolean {
  return Boolean(S.ws && S.ws.d === today() && !S.ws.end);
}
