import { DOTS_COEFF, PC } from '../data/standards.ts';
import { U, shift, today, weekKey } from './format.ts';
import type {
  AggPoint,
  BiologicalSex,
  DotsCoefficients,
  ExerciseData,
  ParsedQuickLog,
  StrengthLevel5,
  StrengthTableRow,
  WeightUnit,
  WorkoutLog,
} from '../types.ts';

export function agg(logs: readonly WorkoutLog[]): AggPoint[] {
  const m: Record<string, AggPoint> = {};
  logs
    .filter((l) => !l.wu)
    .forEach((l) => {
      const existing = m[l.d];
      const a: AggPoint = existing ?? (m[l.d] = { d: l.d, top: 0, vol: 0, orm: 0 });
      a.top = Math.max(a.top, l.w);
      a.vol += l.w * l.r;
      a.orm = Math.max(a.orm, l.w * (1 + l.r / 30));
    });
  return Object.values(m).sort((a, b) => (a.d < b.d ? -1 : 1));
}

function nextTargetValues(
  logs: readonly WorkoutLog[],
  unit: WeightUnit,
): readonly [weightDisplay: number, reps: number] | null {
  if (!logs.length) return null;
  const ld = logs
    .map((l) => l.d)
    .sort()
    .pop();
  if (!ld) return null;
  const s = logs.filter((l) => l.d === ld);
  const top = Math.max(...s.map((l) => l.w));
  const r = Math.max(...s.filter((l) => l.w === top).map((l) => l.r));
  return r >= 10
    ? [U(top, unit) + (unit === 'lb' ? 5 : 2.5), 8]
    : [U(top, unit), r + 1];
}

export function target(e: ExerciseData, unit: WeightUnit): string {
  const next = nextTargetValues(
    e.logs.filter((l) => !l.wu),
    unit,
  );
  return next ? `${next[0]} ${unit} × ${next[1]}` : '';
}

export function sug(
  e: ExerciseData | undefined,
  unit: WeightUnit,
  td = today(),
): readonly [number, number] {
  const next = e
    ? nextTargetValues(
        e.logs.filter((l) => !l.wu && l.d !== td),
        unit,
      )
    : null;
  return next ?? [unit === 'lb' ? 45 : 20, 8];
}

export function streak(logs: readonly WorkoutLog[], td = today()): number {
  const ws = new Set(logs.filter((l) => !l.wu).map((l) => weekKey(l.d)));
  let k = weekKey(td);
  let n = 0;
  if (!ws.has(k)) k = shift(k, -7);
  while (ws.has(k)) {
    n++;
    k = shift(k, -7);
  }
  return n;
}

export function e1(e: ExerciseData | undefined): number {
  return e
    ? Math.max(
        0,
        ...e.logs
          .filter((l) => !l.wu && l.r <= 12)
          .map((l) => l.w * (1 + l.r / 30)),
      )
    : 0;
}

export function stdAt(t: readonly StrengthTableRow[], bw: number): StrengthLevel5 {
  const first = t[0];
  if (!first) return [0, 0, 0, 0, 0];
  let i = 0;
  while (i < t.length - 1) {
    const nextRow = t[i + 1];
    if (!nextRow || nextRow[0] > bw) break;
    i++;
  }
  const a = t[i] ?? first;
  const b = t[Math.min(i + 1, t.length - 1)] ?? a;
  const f = a === b || bw <= a[0] ? 0 : Math.min(1, (bw - a[0]) / (b[0] - a[0]));
  return [
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
    a[3] + (b[3] - a[3]) * f,
    a[4] + (b[4] - a[4]) * f,
    a[5] + (b[5] - a[5]) * f,
  ];
}

function interpolateStandardPct(e: number, L: StrengthLevel5): number {
  for (let i = 0; i < 4; i++) {
    const li = L[i] ?? 0;
    const li1 = L[i + 1] ?? 0;
    const pci = PC[i] ?? 0;
    const pci1 = PC[i + 1] ?? 0;
    if (e < li1) return pci + ((pci1 - pci) * (e - li)) / (li1 - li);
  }
  return Math.min(99, 95 + (4 * (e - L[4])) / (L[4] - L[3]));
}

export function pct(e: number, L: StrengthLevel5): number {
  if (e <= 0) return 0;
  if (e < L[0]) return (PC[0] * e) / L[0];
  return interpolateStandardPct(e, L);
}

export function pctG(e: number, L: StrengthLevel5): number {
  if (e < L[0]) return 5 * Math.max(0, 1 - (L[0] - e) / (L[1] - L[0]));
  return interpolateStandardPct(e, L);
}

export function dotsScore(totalKg: number, bwKg: number, sex: BiologicalSex): number {
  const C: DotsCoefficients = DOTS_COEFF[sex];
  const dn =
    C[0] +
    C[1] * bwKg +
    C[2] * bwKg ** 2 +
    C[3] * bwKg ** 3 +
    C[4] * bwKg ** 4;
  return Math.round((totalKg * 500) / dn);
}

export function formatPlates(w: number, unit: WeightUnit): string {
  const lb = unit === 'lb';
  const bar = lb ? 45 : 20;
  const set = lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  const o: number[] = [];
  if (!(w > 0)) return '';
  if (w <= bar) return `Just the bar (${bar} ${unit})`;
  let r = (w - bar) / 2;
  set.forEach((p) => {
    while (r >= p - 1e-9) {
      o.push(p);
      r -= p;
    }
  });
  return `Per side: ${o.join(' + ')}${r > 0.01 ? ` (+${r.toFixed(2)} short)` : ''}, on a ${bar} ${unit} bar`;
}

const QUICK_RE =
  /^(.+?)\s+(\d+(?:\.\d+)?)\s*(?:kg|lbs?)?\s*(?:x|×|for|by)\s*(\d+)(?:\s*(?:x|×|sets?)\s*(\d+))?\s*$/i;

export function parseQuickLog(input: string): ParsedQuickLog | null {
  const m = input.trim().match(QUICK_RE);
  if (!m) return null;
  const query = m[1];
  const weightRaw = m[2];
  const repsRaw = m[3];
  if (!query || !weightRaw || !repsRaw) return null;
  return {
    query,
    weight: Number(weightRaw),
    reps: Number(repsRaw),
    sets: Number(m[4]) || 1,
  };
}

export function matchQuickExercise(
  query: string,
  candidates: readonly string[],
): string | undefined {
  const q = query.toLowerCase();
  const parts = q.split(' ');
  return (
    candidates.find((n) => n.toLowerCase() === q) ??
    candidates.find((n) => n.toLowerCase().includes(q)) ??
    candidates.find((n) => parts.every((p) => n.toLowerCase().includes(p)))
  );
}
