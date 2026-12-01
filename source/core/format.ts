import type { WeightUnit } from '../types.ts';

export const LB = 2.20462;

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const iso = (d: Date): string =>
  new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

export const today = (): string => iso(new Date());

export const shift = (ds: string, n: number): string => {
  const d = new Date(`${ds}T00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ESC_MAP[c] ?? c);

export const nice = (d: string): string =>
  new Date(`${d}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export const fmt = (n: number): string =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(Math.round(n));

export const U = (w: number, unit: WeightUnit): number =>
  unit === 'lb' ? Math.round(w * LB * 4) / 4 : Math.round(w * 100) / 100;

export const K = (v: number, unit: WeightUnit): number =>
  unit === 'lb' ? Math.round((v / LB) * 100) / 100 : v;

export const tIdx = (): number => (new Date().getDay() + 6) % 7;

export const dayDate = (i: number): string => shift(today(), i - tIdx());

export const weekKey = (ds: string): string => {
  const d = new Date(`${ds}T00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};

export const mmss = (ms: number): string => {
  const s = Math.floor(ms / 1e3);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : String(m)}:${String(s % 60).padStart(2, '0')}`;
};
