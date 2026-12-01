import { U, nice, today } from '../core/format.ts';
import { dotsScore, e1, pct, pctG, stdAt } from '../core/metrics.ts';
import type { AppRuntime } from '../core/state.ts';
import { LV, PC, PULLUP_THRESHOLDS, STD, STDL } from '../data/standards.ts';
import type { BodyMetricKey } from '../types.ts';
import { destroyCharts, mk } from './charts.ts';
import { byId } from './dom.ts';

const BODY_METRICS: readonly (readonly [BodyMetricKey, string])[] = [
  ['bw', 'Body weight'],
  ['waist', 'Waist'],
  ['chest', 'Chest'],
  ['arm', 'Arm'],
];

const BODY_METRIC_LABELS: Record<BodyMetricKey, string> = {
  bw: 'Body weight',
  waist: 'Waist',
  chest: 'Chest',
  arm: 'Arm',
};

export function renderBody(rt: AppRuntime): void {
  destroyCharts(rt.chB);
  const bodyEl = byId('body');
  if (!bodyEl) return;

  const b = rt.S.body.slice().sort((x, y) => (x.d < y.d ? -1 : 1));
  const av = BODY_METRICS.map(([k]) => k).filter((k) => b.some((x) => (x[k] ?? 0) > 0));
  if (!av.includes(rt.bm)) rt.bm = av[0] ?? 'bw';

  const pts = b.filter((x) => (x[rt.bm] ?? 0) > 0);
  const cv = (v: number): number => (rt.bm === 'bw' ? U(v, rt.S.unit) : v);
  const suf = rt.bm === 'bw' ? rt.S.unit : 'cm';
  const f = pts[0];
  const l = pts[pts.length - 1];
  const lVal = l?.[rt.bm] ?? 0;
  const fVal = f?.[rt.bm] ?? 0;
  const diff = cv(lVal) - cv(fVal);

  bodyEl.innerHTML = `<h2>Body</h2><div class="row">
  <div><label for="bb">Body weight (${rt.S.unit})</label><input id="bb" type="number" inputmode="decimal" step="0.1"></div><div><label for="bwa">Waist (cm)</label><input id="bwa" type="number" inputmode="decimal" step="0.1"></div>
  <div><label for="bch">Chest (cm)</label><input id="bch" type="number" inputmode="decimal" step="0.1"></div><div><label for="bar">Arm (cm)</label><input id="bar" type="number" inputmode="decimal" step="0.1"></div></div>
  <label for="bd">Date</label><input id="bd" type="date" value="${today()}">
  <div class="acts"><button class="btn ghost" data-a="bundo">Undo last</button><button class="btn" data-a="bsave">Save entry</button></div>
  ${
    pts.length
      ? `<div class="chips">${av.map((k) => `<button class="chip" data-a="bm" data-m="${k}" aria-pressed="${k === rt.bm}">${BODY_METRIC_LABELS[k]}</button>`).join('')}</div><div class="chart"><canvas id="cb" role="img" aria-label="${BODY_METRIC_LABELS[rt.bm]} chart"></canvas></div>
  <p class="mut">Latest ${cv(lVal)} ${suf}${pts.length > 1 && f ? `. ${diff >= 0 ? '+' : ''}${Math.round(diff * 10) / 10} ${suf} since ${nice(f.d)}` : ''}</p>`
      : '<p class="mut" style="margin-top:16px">Save your first entry to see the trend.</p>'
  }`;

  if (pts.length) {
    mk(
      rt.chB,
      'cb',
      pts.map((x) => nice(x.d)),
      pts.map((x) => Math.round(cv(x[rt.bm] ?? 0) * 10) / 10),
      '#ec4899',
      'line',
      ` ${suf}`,
    );
  }
}

function standardBarHtml(nm: string, p: number, rightLabel: string): string {
  return `<div class='sdr'><div class='sdn'><b>${nm}</b><span>${rightLabel}</span></div><div class='sdb' role='img' aria-label='${nm}: stronger than ${Math.floor(p)} percent of lifters'>${PC.map((x) => `<u style='left:${x}%'></u>`).join('')}<i style='width:${p}%'></i><em style='left:${p}%'></em></div><div class='sdl'>${PC.map((x, i) => `<span style='left:${x}%'>${'BNIAE'[i] ?? ''}</span>`).join('')}</div>`;
}

export function renderStd(rt: AppRuntime): void {
  const el = byId('std');
  if (!el) return;

  const b = rt.S.body
    .filter((x): x is typeof x & { bw: number } => (x.bw ?? 0) > 0)
    .sort((x, y) => (x.d < y.d ? -1 : 1));
  const latest = b[b.length - 1];
  const bw = latest ? latest.bw : 0;
  const sx = rt.S.sex;

  let h = `<h2>Strength standards</h2><p class='mut' style='margin:0 0 12px'>Your lifts against lifters at your body weight.</p><div class='seg'>${(
    [
      ['m', 'Male'],
      ['f', 'Female'],
    ] as const
  )
    .map(
      ([k, v]) =>
        `<button class='chip' data-a='sex' data-k='${k}' aria-pressed='${sx === k}'>${v}</button>`,
    )
    .join('')}</div>`;

  if (!sx || !bw) {
    h += `<p class='mut'>Pick Male or Female and save your body weight above to see your levels.</p>`;
  } else {
    h +=
      `<p class='mut' style='margin:12px 0 0'>At ${U(bw, rt.S.unit)} ${rt.S.unit}</p>` +
      STDL.map(([k, nm, ex]) => {
        const L = stdAt(STD[k][sx], bw);
        const e = e1(rt.S.ex[ex]);
        if (!e) {
          return `<div class='sdr'><div class='sdn'><b>${nm}</b><span>Not logged yet</span></div></div>`;
        }
        const p = pct(e, L);
        const lv = L.filter((x) => e >= x).length;
        const nx = L[lv];
        const lvLabel = lv ? (LV[lv - 1] ?? 'Elite') : 'Below beginner';
        const nextLevelName = LV[lv] ?? '';
        return `${standardBarHtml(nm, p, `${U(e, rt.S.unit)} ${rt.S.unit} est. 1RM`)}<div class='sdt'><b>${lvLabel}</b>, stronger than about ${p >= 99 ? '99' : Math.floor(p)}% of lifters${nx ? `. ${U(nx - e, rt.S.unit)} ${rt.S.unit} to ${nextLevelName}` : ''}</div></div>`;
      }).join('');
  }

  el.innerHTML = `${h}<p class='mut' style='font-size:13px;margin:14px 0 0'>B, N, I, A, E mark Beginner (5%), Novice (20%), Intermediate (50%), Advanced (80%), Elite (95%). Data: Strength Level community standards (millions of logged lifts, to March 2026). These compare you with people who train and log lifts, not the general public, so against everyone you would rank higher. Reps are not ranked on their own: each working set up to 12 reps becomes an estimated 1RM (Epley), so weight and reps share one scale.</p>`;

  stdExtra(rt);
}

export function stdExtra(rt: AppRuntime): void {
  const sx = rt.S.sex;
  const b = rt.S.body
    .filter((x): x is typeof x & { bw: number } => (x.bw ?? 0) > 0)
    .sort((x, y) => (x.d < y.d ? -1 : 1));
  const bw = b[b.length - 1]?.bw ?? 0;
  const el = byId('std');
  const ft = el?.querySelector('p:last-of-type');
  if (!sx || !bw || !ft) return;

  let h = '';
  const sq = e1(rt.S.ex['Squat']);
  const bn = e1(rt.S.ex['Bench Press']);
  const dl = e1(rt.S.ex['Deadlift']);
  if (sq && bn && dl) {
    const t = sq + bn + dl;
    const dots = dotsScore(t, bw, sx);
    h += `<div class='sdr'><div class='sdn'><b>Total</b><span>${U(t, rt.S.unit)} ${rt.S.unit} est.</span></div><div class='sdt'><b>DOTS ${dots}</b>. Body-weight-adjusted score from your estimated squat, bench and deadlift 1RMs. Higher is stronger.</div></div>`;
  }

  const pl = rt.S.ex['Pull-up'];
  const pv = pl
    ? pl.logs
        .filter((l) => !l.wu && l.r <= 12)
        .map((l) => (bw + l.w) * (1 + l.r / 30) - bw)
    : [];
  if (pv.length) {
    const e = Math.max(...pv);
    const L = PULLUP_THRESHOLDS[sx];
    const p = pctG(e, L);
    const lv = L.filter((x) => e >= x).length;
    const nx = L[lv];
    const lvLabel = lv ? (LV[lv - 1] ?? 'Elite') : 'Below beginner';
    const nextLevelName = LV[lv] ?? '';
    h += `${standardBarHtml('Pull-up', p, `${e >= 0 ? '+' : ''}${U(e, rt.S.unit)} ${rt.S.unit} added, est. 1RM`)}<div class='sdt'><b>${lvLabel}</b>, stronger than about ${p >= 99 ? '99' : Math.floor(p)}% of lifters${nx !== undefined ? `. ${U(nx - e, rt.S.unit)} ${rt.S.unit} to ${nextLevelName}` : ''}. Community-wide thresholds, not adjusted for body weight. Log added weight (0 for body weight only).</div></div>`;
  }

  if (h) ft.insertAdjacentHTML('beforebegin', h);
}
