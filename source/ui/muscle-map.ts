import { esc, shift, today, tIdx } from '../core/format.ts';
import { gOf, type AppRuntime } from '../core/state.ts';
import { BK, FR, NEU, R2G, REGS } from '../data/body-svg.ts';
import { GROUPS, GROUP_NAMES, isMuscleGroup } from '../data/muscles.ts';
import type { BodyRegion, BodyShape, MuscleGroup } from '../types.ts';
import { qs, qsa } from './dom.ts';

export function fig(gs: readonly string[], col: string, h: number): string {
  const on = new Set<BodyRegion>(gs.flatMap((g) => (isMuscleGroup(g) ? REGS[g] : [])));
  const view = (shapes: readonly BodyShape[]): string =>
    `<svg viewBox='0 0 100 196' aria-hidden='true'>${NEU.map((s) => `<${s} class='n'/>`).join('')}${shapes
      .map(([id, s]) => `<${s} class='m${on.has(id) ? ' on' : ''}' data-r='${id}'/>`)
      .join('')}</svg>`;
  return `<div class='fg' style='--mc:${col};height:${h}px' role='img' aria-label='Muscles worked: ${esc(gs.join(', '))}'>${view(FR)}${view(BK)}</div>`;
}

export function wkSets(rt: AppRuntime): Partial<Record<MuscleGroup, number>> {
  const start = shift(today(), -6);
  const counts: Partial<Record<MuscleGroup, number>> = {};
  Object.keys(rt.S.ex).forEach((name) => {
    const ex = rt.S.ex[name];
    if (!ex || !isMuscleGroup(ex.g)) return;
    const g = ex.g;
    ex.logs.forEach((l) => {
      if (!l.wu && l.d >= start) {
        counts[g] = (counts[g] ?? 0) + 1;
      }
    });
  });
  return counts;
}

export function lastD(rt: AppRuntime, g: string): string | undefined {
  return Object.keys(rt.S.ex)
    .filter((n) => rt.S.ex[n]?.g === g)
    .flatMap((n) => (rt.S.ex[n]?.logs ?? []).filter((l) => !l.wu).map((l) => l.d))
    .sort()
    .pop();
}

export function ds(rt: AppRuntime, g: string): number {
  const d = lastD(rt, g);
  return d
    ? Math.round(
        (new Date(`${today()}T00:00`).getTime() - new Date(`${d}T00:00`).getTime()) / 864e5,
      )
    : 99;
}

const RECOVERY_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e'] as const;

export function rc(rt: AppRuntime, g: string): string {
  return RECOVERY_COLORS[Math.min(3, ds(rt, g))] ?? '#22c55e';
}

export function intro(): void {
  const m = qs('.map');
  if (m instanceof HTMLElement) {
    m.classList.remove('in');
    void m.offsetWidth;
    m.classList.add('in');
    setTimeout(() => m.classList.remove('in'), 1800);
  }
}

export function flexM(g: string, cb: () => void): void {
  qsa(`.map [data-mg='${g}']`).forEach((el) => {
    el.classList.remove('fl');
    void el.getBoundingClientRect();
    el.classList.add('fl');
  });
  setTimeout(cb, 450);
}

export function mapFig(rt: AppRuntime): string {
  const w = wkSets(rt);
  const tg = new Set((rt.S.plan[tIdx()]?.x ?? []).map((n) => gOf(rt.S, n)));
  const L = rt.mv === 'F' ? FR : BK;
  const rec = rt.mm === 'rec';
  const col = (g: MuscleGroup): string => (rec ? rc(rt, g) : GROUPS[g]);

  rt.RG = GROUP_NAMES.filter((g) => ds(rt, g) >= 2).sort((a, b) => ds(rt, b) - ds(rt, a)).slice(0, 3);

  const sh = L.map(([id, s]) => {
    const g = R2G[id];
    const c = w[g] ?? 0;
    const l = rec ? 4 : c ? Math.min(4, Math.ceil(c / 4)) : 0;
    const daysAgo = ds(rt, g);
    const label = rec
      ? daysAgo > 90
        ? 'not trained yet'
        : `${daysAgo} days since trained`
      : `${c} sets in the last 7 days`;
    return `<${s} class='mp l${l}${tg.has(g) ? ' tg' : ''}' style='--c:${col(g)};--d:${GROUP_NAMES.indexOf(g)}' data-mg='${g}' tabindex='0' role='button' aria-label='${g}: ${label}'/>`;
  }).join('');

  return `<div class='seg mvs'><button class='chip' data-a='mv' data-v='F' aria-pressed='${rt.mv === 'F'}'>Front</button><button class='chip' data-a='mv' data-v='B' aria-pressed='${rt.mv === 'B'}'>Back</button></div><div class='seg mvs'><button class='chip' data-a='mm' data-v='vol' aria-pressed='${!rec}'>Volume</button><button class='chip' data-a='mm' data-v='rec' aria-pressed='${rec}'>Recovery</button></div>
  <div class='map'><svg viewBox='0 0 100 196' role='group' aria-label='Body map, ${rt.mv === 'F' ? 'front' : 'back'} view'>${NEU.map((s) => `<${s} class='n'/>`).join('')}${sh}</svg></div>
  <div class='lg'>${GROUP_NAMES.map((g) => `<button class='lc' style='--c:${col(g)}' data-mg='${g}'><i></i>${g}<b>${rec ? (ds(rt, g) > 90 ? '—' : `${ds(rt, g)}d`) : (w[g] ?? 0)}</b></button>`).join('')}</div>
  ${
    rec
      ? `<p class='mut' style='margin:14px 0 8px'>${rt.RG.length ? `Ready to train: <b>${rt.RG.join(', ')}</b>` : 'Everything is still recovering. Rest or go light.'}</p>${rt.RG.length ? `<button class='btn' data-a='rplan'>Plan today with these</button>` : ''}<p class='mut' style='font-size:13px'>Red: trained today. Orange: yesterday. Yellow: 2 days ago. Green: 3 or more days, or never.</p>`
      : ''
  }`;
}
