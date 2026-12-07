import { U, dayDate, esc, fmt, today, tIdx } from '../core/format.ts';
import { sug, target } from '../core/metrics.ts';
import { allLogs, gOf, save, wsOn, type AppRuntime } from '../core/state.ts';
import { LIBL } from '../data/exercises.ts';
import { DN, GROUPS, PARENT_ENTRIES, groupColor, isMuscleGroup } from '../data/muscles.ts';
import type { MuscleGroup, PlanDay } from '../types.ts';
import { byId, qs } from './dom.ts';
import { fig, mapFig } from './muscle-map.ts';
import { toast } from './theme.ts';

export function setT(rt: AppRuntime, n: string): void {
  const e = rt.S.ex[n];
  const td = e ? e.logs.filter((l) => l.d === today() && !l.wu) : [];
  const last = td[td.length - 1];
  if (last) {
    rt.tw = U(last.w, rt.S.unit);
    rt.tr = last.r;
  } else {
    const [w, r] = sug(e, rt.S.unit);
    rt.tw = w;
    rt.tr = r;
  }
}

const stepper = (k: 'w' | 'r', v: number, u: string): string =>
  `<div class='sp'><button data-a='s' data-k='${k}' data-d='-1' aria-label='Decrease ${u}'>−</button><div><input id='t${k}' type='number' inputmode='decimal' value='${v}' aria-label='${u}'><small>${u}</small></div><button data-a='s' data-k='${k}' data-d='1' aria-label='Increase ${u}'>+</button></div>`;

export function swap(): void {
  const f = qs('#p-today .fx');
  if (f instanceof HTMLElement) {
    f.classList.remove('sw');
    void f.offsetWidth;
    f.classList.add('sw');
  }
}

export function renderToday(rt: AppRuntime): void {
  const container = byId('p-today');
  if (!container) return;

  const p: PlanDay = rt.S.plan[tIdx()] ?? { t: '', x: [] };
  const xs = p.x;
  const td = today();
  const done = (n: string): boolean => (rt.S.ex[n]?.logs ?? []).some((l) => l.d === td && !l.wu);

  if (!xs.includes(rt.cn)) {
    rt.cn = xs.find((n) => !done(n)) ?? xs[0] ?? '';
    if (rt.cn) setT(rt, rt.cn);
  }

  const e = rt.S.ex[rt.cn];
  const sets = e ? e.logs.filter((l) => l.d === td) : [];
  const g = gOf(rt.S, rt.cn);
  const col = groupColor(g);
  const all = allLogs(rt.S).filter((l) => l.d === td && !l.wu);
  const vol = all.reduce((s, l) => s + l.w * l.r, 0);
  const tg = e ? target(e, rt.S.unit) : '';
  const workingToday = sets.filter((l) => !l.wu);
  const lastWorking = workingToday[workingToday.length - 1];

  const h = !xs.length
    ? `<div class='panel'><h2>Rest day</h2><p class='mut'>Nothing is planned for today. Build a workout by muscle, or log a lift anyway.</p><div class='acts'><button class='btn ghost' data-a='tplan'>Plan today</button><button class='btn' data-a='tlog'>Log a lift</button></div></div>`
    : `<div class='panel focus' style='--c:${col}'><div class='ft'><b>${esc(p.t || 'Today')}</b><span class='mut'>${all.length} sets, ${fmt(U(vol, rt.S.unit))} ${rt.S.unit}</span></div>
  <div class='dots'>${xs.map((n, i) => `<button class='dot${n === rt.cn ? ' cur' : ''}${done(n) ? ' ok' : ''}' data-a='tsel' data-n='${i}' aria-label='${esc(n)}'></button>`).join('')}</div>
  <div class='fx'>${g ? fig([g], col, 150) : ''}<div><h2>${esc(rt.cn)}</h2><span class='grp'>${g}</span><p class='mut'>${tg ? `Target: ${tg}` : 'First time, start light'}</p></div></div>
  <div class='sets'>${
    sets.length && e
      ? sets
          .map(
            (l, i) =>
              `<button class='st${l.wu ? ' wu' : ''}${rt.fx && i === sets.length - 1 ? ' pop' : ''}' data-a='eset' data-i='${e.logs.indexOf(l)}' aria-label='Edit set'>${U(l.w, rt.S.unit)} × ${l.r}</button>`,
          )
          .join('')
      : `<span class='mut'>No sets yet today</span>`
  }</div>
  <div class='step'>${stepper('w', rt.tw, rt.S.unit)}${stepper('r', rt.tr, 'reps')}</div>
  ${
    lastWorking
      ? `<button class='btn ghost' data-a='trep' style='width:100%;margin-bottom:8px'>Repeat last set: ${U(lastWorking.w, rt.S.unit)} × ${lastWorking.r}</button>`
      : ''
  }<button class='btn big' data-a='tlogset'>Log set</button>
  <div class='nv'><button class='btn ghost' data-a='tprev'>‹ Previous</button><button class='btn ghost' data-a='tnext'>Next ›</button></div></div>`;

  container.innerHTML = `${h}<div class='panel'><div class='qk'><input id='qi' placeholder='Quick log: bench 60 x 8' aria-label='Quick log, for example bench 60 x 8'><button class='btn ghost' data-a='qmic' aria-label='Speak a set'>🎙</button><button class='btn' data-a='qgo'>Log</button></div>${
    wsOn(rt.S)
      ? `<button class='btn ghost' data-a='fin' style='width:100%;margin-top:10px'>Finish workout</button>`
      : ''
  }</div><div class='panel'><h2>Body map</h2><p class='mut' style='margin:0 0 4px'>Last 7 days. Brighter means more sets. Dashed outline means planned today. Tap a muscle.</p>${mapFig(rt)}</div>`;
}

export function renderPlan(rt: AppRuntime): void {
  const planEl = byId('plan');
  if (!planEl) return;

  const p: PlanDay = rt.S.plan[rt.selDay] ?? { t: '', x: [] };
  const dd = dayDate(rt.selDay);
  const isd = (n: string): boolean => (rt.S.ex[n]?.logs ?? []).some((l) => l.d === dd);
  const dn = p.x.filter(isd).length;
  const gs = [...new Set(p.x.map((n) => gOf(rt.S, n)).filter(Boolean))];

  const item = (n: string): string => {
    const g = gOf(rt.S, n);
    return `<div class='it${isd(n) ? ' done' : ''}'><span class='ok'>${isd(n) ? '✓' : ''}</span><span class='n'>${esc(n)}</span>${g ? fig([g], groupColor(g), 50) : ''}<button class='btn ghost' data-a='plog' data-n='${p.x.indexOf(n)}'>+ Set</button><button class='btn ghost' data-a='prm' data-n='${p.x.indexOf(n)}' aria-label='Remove ${esc(n)}'>×</button></div>`;
  };

  const opts = [
    ...LIBL.filter((x) => x[1] === rt.pg).map((x) => x[0]),
    ...Object.keys(rt.S.ex).filter(
      (n) => rt.S.ex[n]?.g === rt.pg && !LIBL.some((x) => x[0] === n),
    ),
  ];

  const firstGroup = gs[0];
  const headerFigCol = gs.length > 1 ? 'var(--acc)' : groupColor(firstGroup ?? '');
  const pgColor = isMuscleGroup(rt.pg) ? GROUPS[rt.pg] : '#6d5efc';

  planEl.innerHTML = `<h2>Weekly plan</h2><div class='days'>${DN.map((d, i) => {
    const q = rt.S.plan[i];
    const lb = q
      ? q.t || [...new Set(q.x.map((n) => gOf(rt.S, n)).filter(Boolean))].slice(0, 2).join('+')
      : '';
    return `<button class='day${i === tIdx() ? ' now' : ''}' data-a='day' data-i='${i}' aria-pressed='${i === rt.selDay}'>${d}<small>${esc(lb || 'Rest')}</small></button>`;
  }).join('')}</div>
  <div class='pd'><div class='dh'>${gs.length ? fig(gs, headerFigCol, 128) : ''}<div style='flex:1;min-width:0'><input class='t' id='pt' placeholder='Name this day (Push, Legs, Back and biceps)' value='${esc(p.t)}' aria-label='Day name'>
  <div class='chips' style='margin:0 0 8px'>${gs.map((g) => `<span class='chip' aria-pressed='true' style='--c:${groupColor(g)}'>${g}</span>`).join('')}</div>
  ${p.x.length ? `<div class='bar'><i style='width:${(dn / p.x.length) * 100}%'></i></div><p class='mut' style='margin:6px 0 0'>${dn} of ${p.x.length} done</p>` : `<p class='mut'>Rest day. Pick muscles below to build a workout.</p>`}</div></div>
  ${gs.map((g) => `<div class='gh' style='--c:${groupColor(g)}'>${g}</div>${p.x.filter((n) => gOf(rt.S, n) === g).map(item).join('')}`).join('')}${p.x.filter((n) => !gOf(rt.S, n)).map(item).join('')}
  <h3>Add exercises by muscle</h3>${PARENT_ENTRIES.map(([k, v]) => `<div class='pl'>${k}</div><div class='chips' style='margin-top:4px'>${v.map((g) => `<button class='chip' data-a='pg' data-g='${g}' aria-pressed='${rt.pg === g}' style='--c:${GROUPS[g]}'>${g}</button>`).join('')}</div>`).join('')}
  ${rt.pg ? `<div class='pills'>${opts.map((n) => `<button class='pill${p.x.includes(n) ? ' on' : ''}' style='--c:${pgColor}' data-a='ppick' data-n='${esc(n)}'>${p.x.includes(n) ? '✓ ' : '+ '}${esc(n)}</button>`).join('')}</div>` : ''}
  <div class='addrow'><div class='sw' style='flex:1'><input class='sx' id='pa' placeholder='Or search all exercises' aria-label='Search all exercises'></div><button class='btn' data-a='padd'>Add</button></div></div>`;

  const c = qs('#plan .days');
  const d = qs('#plan .day[aria-pressed="true"]');
  if (c instanceof HTMLElement && d instanceof HTMLElement) {
    c.scrollLeft = d.offsetLeft - c.clientWidth / 2 + d.offsetWidth / 2;
  }
}

export function addPlan(rt: AppRuntime, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  const p = rt.S.plan[rt.selDay] ?? (rt.S.plan[rt.selDay] = { t: '', x: [] });
  if (!p.x.includes(trimmed)) p.x.push(trimmed);
  save(rt);
  renderPlan(rt);
}

export function planSug(
  rt: AppRuntime,
  gs: readonly MuscleGroup[],
  onRender: () => void,
): void {
  const d = tIdx();
  const p = rt.S.plan[d] ?? (rt.S.plan[d] = { t: '', x: [] });
  p.t = p.t || 'Suggested';
  gs.forEach((g) => {
    const own = Object.keys(rt.S.ex)
      .filter((n) => rt.S.ex[n]?.g === g)
      .slice(0, 2);
    const lib = LIBL.filter((x) => x[1] === g).map((x) => x[0]);
    [...own, ...lib]
      .filter((n, i, a) => a.indexOf(n) === i)
      .slice(0, 2)
      .forEach((n) => {
        if (!p.x.includes(n)) p.x.push(n);
      });
  });
  save(rt);
  onRender();
  toast(rt, 'Added to today\u2019s plan');
}
