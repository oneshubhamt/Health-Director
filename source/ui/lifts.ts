import { U, esc, nice } from '../core/format.ts';
import { agg, target } from '../core/metrics.ts';
import type { AppRuntime } from '../core/state.ts';
import { GROUPS, GROUP_NAMES, METRICS, METRIC_KEYS, PAR, groupColor } from '../data/muscles.ts';
import type { ParentCategory } from '../types.ts';
import { destroyCharts, mk } from './charts.ts';
import { byId, qs } from './dom.ts';
import { fig } from './muscle-map.ts';

function card(rt: AppRuntime, n: string, i: number): string {
  const e = rt.S.ex[n];
  if (!e) return '';
  const a = agg(e.logs);
  const last = e.logs[e.logs.length - 1];
  const k = rt.metric[n] ?? 'top';
  const pr = a.length ? Math.max(...a.map((x) => x.top)) : 0;
  const firstAgg = a[0];
  const lastAgg = a[a.length - 1];
  const d = a.length > 1 && firstAgg && lastAgg ? lastAgg.top - firstAgg.top : 0;
  const t = target(e, rt.S.unit);

  return `<article class="card${rt.openC.has(n) ? ' open' : ''}" data-n="${esc(n)}" style="--c:${groupColor(e.g)}">
  <div class="top"><div><h2>${esc(n)}</h2><span class="grp">${esc(e.g)}</span></div><div class="pr"><b>${U(pr, rt.S.unit)} ${rt.S.unit}</b>personal best${a.length > 1 && firstAgg ? `<br>${d >= 0 ? '+' : ''}${U(d, rt.S.unit)} since ${nice(firstAgg.d)}` : ''}</div></div>
  ${t ? `<div class="next">Next session: <b>${t}</b></div>` : ''}
  <div class="chips">${METRIC_KEYS.map((m) => `<button class="chip" data-a="m" data-i="${i}" data-m="${m}" aria-pressed="${m === k}">${METRICS[m]}</button>`).join('')}</div>
  <div class="chart"><canvas id="c${i}" role="img" aria-label="${esc(n)} progress chart"></canvas></div>
  <div class="foot">${last ? `<span class="last" title="${esc(last.note ?? '')}">Last: ${U(last.w, rt.S.unit)} ${rt.S.unit} × ${last.r}${last.wu ? ' (warm-up)' : ''}${last.rpe ? `, RPE ${last.rpe}` : ''}, ${nice(last.d)}${last.note ? `. ${esc(last.note)}` : ''}</span>` : ''}
  <button class="btn ghost" data-a="elast" data-i="${i}">Edit last</button><button class="btn ghost" data-a="undo" data-i="${i}">Undo set</button><button class="btn ghost" data-a="del" data-i="${i}">${rt.armed === i ? 'Tap to confirm' : 'Delete'}</button><button class="btn" data-a="log" data-i="${i}" style="margin-left:auto">+ Set</button></div></article>`;
}

export function renderLifts(rt: AppRuntime): void {
  destroyCharts(rt.chL);
  const g = byId('grid');
  if (!g) return;

  const q = (byId<HTMLInputElement>('lq')?.value ?? '').trim().toLowerCase();
  const srch = qs('.srch');
  if (srch instanceof HTMLElement) srch.hidden = !rt.NAMES.length;

  if (!rt.NAMES.length) {
    g.innerHTML = `<div class='empty'><h2>No lifts logged yet</h2><p>Log your first set, or load sample data to see how the charts look.</p><button class='btn' data-a='demo'>Load sample data</button></div>`;
    return;
  }

  const have = GROUP_NAMES.filter((x) => rt.NAMES.some((n) => rt.S.ex[n]?.g === x));
  if (rt.lg && !have.some((x) => x === rt.lg)) rt.lg = '';

  const out = rt.NAMES.map((n, i): readonly [string, number] => [n, i]).filter(
    ([n]) => n.toLowerCase().includes(q) && (!rt.lg || rt.S.ex[n]?.g === rt.lg),
  );

  const chips = `<div class='chips'><button class='chip' data-a='lg' data-g='' aria-pressed='${!rt.lg}'>All</button>${have.map((x) => `<button class='chip' data-a='lg' data-g='${x}' aria-pressed='${rt.lg === x}' style='--c:${GROUPS[x]}'>${x}</button>`).join('')}</div>`;

  let lp: ParentCategory | '' = '';
  const secs = GROUP_NAMES.filter((x) => out.some(([n]) => rt.S.ex[n]?.g === x))
    .map((x) => {
      const m = out.filter(([n]) => rt.S.ex[n]?.g === x);
      const pa = PAR[x];
      const hd = pa !== lp ? ((lp = pa), `<h3 class='par'>${pa}</h3>`) : '';
      return `${hd}<section class='sec' style='--c:${GROUPS[x]}'><div class='sh'>${fig([x], GROUPS[x], 64)}<div><h2>${x}</h2><span class='mut'>${m.length} exercise${m.length > 1 ? 's' : ''}</span></div></div><div class='grid'>${m.map(([n, i]) => card(rt, n, i)).join('')}</div></section>`;
    })
    .join('');

  g.innerHTML = chips + (secs || '<p class="mut">No lifts match your search.</p>');

  out.forEach(([n, i]) => {
    const e = rt.S.ex[n];
    if (!e) return;
    const a = agg(e.logs);
    const k = rt.metric[n] ?? 'top';
    mk(
      rt.chL,
      `c${i}`,
      a.map((x) => nice(x.d)),
      a.map((x) => Math.round(U(x[k], rt.S.unit) * 10) / 10),
      groupColor(e.g),
      k === 'vol' ? 'bar' : 'line',
      ` ${rt.S.unit}`,
    );
  });
}
