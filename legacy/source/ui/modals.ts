import { K, U, esc, fmt, nice, shift, today, tIdx, weekKey } from '../core/format.ts';
import { agg, formatPlates } from '../core/metrics.ts';
import { allLogs, gOf, save, wsOn, type AppRuntime } from '../core/state.ts';
import { LIBL } from '../data/exercises.ts';
import { GROUPS, GROUP_NAMES, PAR, groupColor } from '../data/muscles.ts';
import { QT } from '../data/quotes.ts';
import type { MuscleGroup, ParentCategory, PlanDay, WorkoutLog } from '../types.ts';
import { destroyCharts, mk } from './charts.ts';
import { byId, qsa } from './dom.ts';
import { fig } from './muscle-map.ts';
import { burst, toast } from './theme.ts';

function getAudioContextConstructor(): typeof AudioContext | undefined {
  return window.AudioContext ?? window.webkitAudioContext;
}

export function showSug(rt: AppRuntime, inputEl: HTMLInputElement): void {
  const parent = inputEl.parentElement;
  if (!parent) return;

  let b = parent.querySelector<HTMLElement>('.sug');
  if (!b) {
    b = document.createElement('div');
    b.className = 'sug';
    parent.appendChild(b);
  }

  const q = inputEl.value.trim().toLowerCase();
  const seen = new Set<string>();
  const all = [
    ...Object.entries(rt.S.ex).map(([n, e]): readonly [string, string] => [n, e.g]),
    ...LIBL,
  ].filter((x) => !seen.has(x[0]) && seen.add(x[0]));

  const r = all.filter((x) => x[0].toLowerCase().includes(q));
  const opt = (x: readonly [string, string]): string =>
    `<button type='button' class='opt' data-p='${esc(x[0])}' data-g='${esc(x[1])}'>${esc(x[0])}</button>`;

  let h = '';
  let lp2: ParentCategory | '' = '';
  GROUP_NAMES.forEach((g) => {
    const m = r.filter((x) => x[1] === g);
    if (m.length) {
      if (PAR[g] !== lp2) {
        lp2 = PAR[g];
        h += `<div class='pr2'>${lp2}</div>`;
      }
      h += `<div class='gh' style='--c:${GROUPS[g]}'>${g}</div>${m.slice(0, q ? 4 : 40).map(opt).join('')}`;
    }
  });

  if (q && !all.some((x) => x[0].toLowerCase() === q)) {
    const trimmed = inputEl.value.trim();
    h += `<button type='button' class='opt' data-p='${esc(trimmed)}' data-g=''>Add “${esc(trimmed)}” as a custom exercise</button>`;
  }

  b.innerHTML = h || '<div class="opt">No matches</div>';
}

export function syncSheet(rt: AppRuntime): void {
  const fn = byId<HTMLInputElement>('fn');
  const fg = byId<HTMLSelectElement>('fg');
  const gwrap = byId('gwrap');
  const sf = byId('sf');
  if (!fn || !fg || !gwrap || !sf) return;

  const n = fn.value.trim();
  const ex = rt.S.ex[n];
  const lb = LIBL.find((x) => x[0] === n);
  if (!ex && lb) fg.value = lb[1];
  gwrap.style.display = ex || lb ? 'none' : 'block';
  const g = ex ? ex.g : fg.value;
  sf.innerHTML = n ? fig([g], groupColor(g), 100) : '';
}

export function plates(rt: AppRuntime): void {
  const fw = byId<HTMLInputElement>('fw');
  const pl = byId('pl');
  if (!fw || !pl) return;
  pl.textContent = formatPlates(parseFloat(fw.value), rt.S.unit);
}

export function openSheet(rt: AppRuntime, n?: string): void {
  const veil = byId('veil');
  const fd = byId<HTMLInputElement>('fd');
  const fn = byId<HTMLInputElement>('fn');
  const fw = byId<HTMLInputElement>('fw');
  if (veil) veil.classList.add('on');
  if (fd) fd.value = fd.value || today();
  if (n && fn) {
    fn.value = n;
    syncSheet(rt);
    fw?.focus();
  } else {
    fn?.focus();
  }
}

export function tickRest(rt: AppRuntime): void {
  const restEl = byId('rest');
  const rtEl = byId('rt');
  if (!restEl || !rtEl) return;

  const s = Math.ceil((rt.tEnd - Date.now()) / 1000);
  if (s <= 0) {
    clearInterval(rt.ti);
    rtEl.textContent = 'Go!';
    try {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      const AudioCtx = getAudioContextConstructor();
      if (AudioCtx) {
        const a = new AudioCtx();
        const o = a.createOscillator();
        o.connect(a.destination);
        o.frequency.value = 880;
        o.start();
        o.stop(a.currentTime + 0.25);
      }
    } catch {
      // Audio/vibration may be blocked by browser policies.
    }
    setTimeout(() => {
      if (Date.now() >= rt.tEnd) restEl.classList.remove('on');
    }, 3500);
    return;
  }

  restEl.style.setProperty('--p', String(Math.max(0, Math.min(1, s / rt.S.rest))));
  rtEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function startRest(rt: AppRuntime): void {
  rt.tEnd = Date.now() + rt.S.rest * 1000;
  byId('rest')?.classList.add('on');
  clearInterval(rt.ti);
  rt.ti = setInterval(() => tickRest(rt), 250);
  tickRest(rt);
}

export function logSet(
  rt: AppRuntime,
  n: string,
  w: number,
  r: number,
  onRender: () => void,
): void {
  if (!n || !(w >= 0) || !(r > 0)) {
    toast(rt, 'Set weight and reps');
    return;
  }
  const e = rt.S.ex[n] ?? (rt.S.ex[n] = { g: gOf(rt.S, n) || 'Chest', logs: [] });
  const kw = K(w, rt.S.unit);
  const prev = e.logs.filter((l) => !l.wu).map((l) => l.w);
  const pr = prev.length > 0 && kw > Math.max(...prev);

  e.logs.push({ d: today(), w: kw, r });
  if (!wsOn(rt.S)) rt.S.ws = { d: today(), start: Date.now() };
  save(rt);
  rt.fx = 1;
  onRender();
  rt.fx = 0;

  if (pr) {
    toast(rt, `New PR on ${n}: ${w} ${rt.S.unit} 🏆`, 'pr');
    burst(40);
  } else {
    toast(rt, 'Set logged');
  }
  startRest(rt);
}

export function addSetFromSheet(rt: AppRuntime, onRender: () => void): void {
  const fn = byId<HTMLInputElement>('fn');
  const fw = byId<HTMLInputElement>('fw');
  const fr = byId<HTMLInputElement>('fr');
  const fd = byId<HTMLInputElement>('fd');
  const fg = byId<HTMLSelectElement>('fg');
  const ft = byId<HTMLSelectElement>('ft');
  const frpe = byId<HTMLSelectElement>('frpe');
  const fnote = byId<HTMLInputElement>('fnote');
  if (!fn || !fw || !fr || !fd || !fg || !ft || !frpe || !fnote) return;

  const n = fn.value.trim();
  const w = K(parseFloat(fw.value), rt.S.unit);
  const r = parseInt(fr.value, 10);
  const d = fd.value || today();
  if (!n || !(w >= 0) || !(r > 0)) {
    toast(rt, 'Add a name, weight and reps');
    return;
  }

  const e = rt.S.ex[n] ?? (rt.S.ex[n] = { g: fg.value, logs: [] });
  const wu = ft.value === 'w';
  const rpe = parseFloat(frpe.value) || 0;
  const note = fnote.value.trim();
  const prev = e.logs.filter((l) => !l.wu).map((l) => l.w);
  const pr = !wu && prev.length > 0 && w > Math.max(...prev);

  const l: WorkoutLog = { d, w, r };
  if (wu) l.wu = 1;
  if (rpe) l.rpe = rpe;
  if (note) l.note = note;

  e.logs.push(l);
  if (!wsOn(rt.S)) rt.S.ws = { d: today(), start: Date.now() };
  save(rt);
  onRender();
  syncSheet(rt);
  fr.value = '';
  fnote.value = '';

  if (pr) {
    toast(rt, `New PR on ${n}: ${U(w, rt.S.unit)} ${rt.S.unit} 🏆`, 'pr');
    burst(40);
  } else {
    toast(rt, 'Set added');
  }
  startRest(rt);
  fr.focus();
}

export function editSet(rt: AppRuntime, n: string, i: number): void {
  const l = rt.S.ex[n]?.logs[i];
  const ms = byId('ms');
  if (!l || !ms) return;
  rt.ed = { n, i };
  ms.innerHTML = `<h3>Edit set</h3><p class='mut'>${esc(n)}, ${nice(l.d)}</p><div class='step'><div class='sp'><button data-a='es' data-k='w' data-d='-1' aria-label='Decrease weight'>−</button><div><input id='ew' type='number' inputmode='decimal' value='${U(l.w, rt.S.unit)}' aria-label='Weight'><small>${rt.S.unit}</small></div><button data-a='es' data-k='w' data-d='1' aria-label='Increase weight'>+</button></div><div class='sp'><button data-a='es' data-k='r' data-d='-1' aria-label='Decrease reps'>−</button><div><input id='er' type='number' inputmode='numeric' value='${l.r}' aria-label='Reps'><small>reps</small></div><button data-a='es' data-k='r' data-d='1' aria-label='Increase reps'>+</button></div></div><label for='ewu'>Set type</label><select id='ewu'><option value='k'>Working set</option><option value='w'${l.wu ? ' selected' : ''}>Warm-up</option></select><div class='acts'><button class='btn ghost' data-a='edel'>Delete set</button><button class='btn' data-a='esave'>Save</button></div>`;
  byId('mveil')?.classList.add('on');
}

export function openFinish(rt: AppRuntime): void {
  const td = today();
  const lg: Array<{ n: string; w: number; r: number }> = [];
  Object.keys(rt.S.ex).forEach((n) => {
    rt.S.ex[n]?.logs.forEach((l) => {
      if (l.d === td && !l.wu) lg.push({ n, w: l.w, r: l.r });
    });
  });

  if (!lg.length) {
    toast(rt, 'Log a set first');
    return;
  }

  const vol = lg.reduce((s, l) => s + l.w * l.r, 0);
  const ns = [...new Set(lg.map((l) => l.n))];
  const gs = [...new Set(ns.map((n) => gOf(rt.S, n)).filter(Boolean))];
  const prs = ns.filter((n) => {
    const pv = (rt.S.ex[n]?.logs ?? []).filter((l) => !l.wu && l.d < td).map((l) => l.w);
    return pv.length > 0 && Math.max(...lg.filter((l) => l.n === n).map((l) => l.w)) > Math.max(...pv);
  });
  const mn =
    wsOn(rt.S) && rt.S.ws ? Math.max(1, Math.round((Date.now() - rt.S.ws.start) / 6e4)) : 0;

  rt.FIN = `Workout ${nice(td)}: ${ns.length} exercises, ${lg.length} sets, ${fmt(U(vol, rt.S.unit))} ${rt.S.unit} lifted${mn ? `, ${mn} min` : ''}.${prs.length ? ` New PRs: ${prs.join(', ')}.` : ''} Muscles: ${gs.join(', ')}.`;

  const ms = byId('ms');
  if (!ms) return;
  const headerFigCol = gs.length > 1 ? 'var(--acc)' : groupColor(gs[0] ?? '');

  ms.innerHTML = `<h3>Workout summary</h3><div class='dh'>${fig(gs, headerFigCol, 130)}<div class='tiles' style='flex:1'><div class='tile'><b>${mn || '-'}</b><span>minutes</span></div><div class='tile'><b>${lg.length}</b><span>sets</span></div><div class='tile'><b>${fmt(U(vol, rt.S.unit))}</b><span>${rt.S.unit} lifted</span></div><div class='tile'><b>${ns.length}</b><span>exercises</span></div></div></div>${
    prs.length
      ? `<h3>New records</h3><div class='pills'>${prs.map((n) => `<span class='pill on' style='--c:#f5a30a'>🏆 ${esc(n)}</span>`).join('')}</div>`
      : ''
  }<h3>Muscles worked</h3><div class='chips'>${gs.map((g) => `<span class='chip' aria-pressed='true' style='--c:${groupColor(g)}'>${g}</span>`).join('')}</div><div class='acts'><button class='btn ghost' data-a='fkeep'>Keep going</button><button class='btn ghost' data-a='fshare'>Share</button><button class='btn' data-a='fend'>End workout</button></div>`;
  byId('mveil')?.classList.add('on');
}

export function renderMuscle(rt: AppRuntime): void {
  destroyCharts(rt.chM);
  const g = rt.mgc;
  const ms = byId('ms');
  if (!g || !ms) return;

  const col = GROUPS[g];
  const ns = Object.keys(rt.S.ex).filter((n) => rt.S.ex[n]?.g === g);
  const st = shift(weekKey(today()), -49);
  const cnt: number[] = Array.from({ length: 8 }, () => 0);

  ns.forEach((n) => {
    (rt.S.ex[n]?.logs ?? [])
      .filter((l) => !l.wu && l.d >= st)
      .forEach((l) => {
        const i = Math.floor(
          (new Date(`${l.d}T00:00`).getTime() - new Date(`${st}T00:00`).getTime()) / 6048e5,
        );
        if (i >= 0 && i < 8) {
          cnt[i] = (cnt[i] ?? 0) + 1;
        }
      });
  });

  const last = ns
    .flatMap((n) => (rt.S.ex[n]?.logs ?? []).filter((l) => !l.wu))
    .map((l) => l.d)
    .sort()
    .pop();
  const p: PlanDay = rt.S.plan[tIdx()] ?? { t: '', x: [] };
  const lib = [
    ...LIBL.filter((x) => x[1] === g).map((x) => x[0]),
    ...ns.filter((n) => !LIBL.some((x) => x[0] === n)),
  ];

  ms.innerHTML = `<div class='dh'>${fig([g], col, 110)}<div style='flex:1'><h3 style='color:${col}'>${g}</h3><p class='mut'>${cnt[7] ?? 0} sets this week. ${last ? `Last trained ${nice(last)}.` : 'Not trained yet.'}</p></div></div>
  <div class='chart' style='height:130px'><canvas id='cm' role='img' aria-label='Sets per week for ${g}'></canvas></div><p class='mut'>Sets per week, last 8 weeks</p>
  ${ns
    .map((n) => {
      const e = rt.S.ex[n];
      if (!e) return '';
      const a = agg(e.logs);
      const l = e.logs[e.logs.length - 1];
      const pr = a.length ? Math.max(...a.map((x) => x.top)) : 0;
      if (!l) return '';
      return `<div class='it'><span class='n'><b>${esc(n)}</b><br><small class='mut'>Last ${U(l.w, rt.S.unit)} ${rt.S.unit} × ${l.r}, ${nice(l.d)}. Best ${U(pr, rt.S.unit)} ${rt.S.unit}</small></span><button class='btn ghost' data-a='mset' data-n='${esc(n)}'>+ Set</button></div>`;
    })
    .join('')}
  <h3>Add to today's workout</h3><div class='pills'>${lib.map((n) => `<button class='pill${p.x.includes(n) ? ' on' : ''}' style='--c:${col}' data-a='madd' data-n='${esc(n)}'>${p.x.includes(n) ? '✓ ' : '+ '}${esc(n)}</button>`).join('')}</div>
  <div class='acts'><button class='btn' data-a='mclose'>Done</button></div>`;

  mk(
    rt.chM,
    'cm',
    cnt.map((_, i) => nice(shift(st, i * 7))),
    cnt,
    col,
    'bar',
    ' sets',
  );
}

export function openMuscle(rt: AppRuntime, g: MuscleGroup): void {
  rt.mgc = g;
  renderMuscle(rt);
  byId('mveil')?.classList.add('on');
}

export function openDay(rt: AppRuntime, d: string): void {
  const ms = byId('ms');
  if (!ms) return;

  const rows = Object.keys(rt.S.ex)
    .map((n): readonly [string, WorkoutLog[]] => [
      n,
      (rt.S.ex[n]?.logs ?? []).filter((l) => l.d === d),
    ])
    .filter((x) => x[1].length > 0);

  const w = allLogs(rt.S).filter((l) => l.d === d && !l.wu);
  const vol = w.reduce((s, l) => s + l.w * l.r, 0);

  ms.innerHTML =
    `<h3>${new Date(`${d}T00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</h3><p class='mut'>${w.length} working sets, ${fmt(U(vol, rt.S.unit))} ${rt.S.unit}</p>` +
    rows
      .map(
        ([n, ls]) =>
          `<div class='gh' style='--c:${groupColor(rt.S.ex[n]?.g ?? '', '#888')}'>${esc(n)}</div><div class='sets'>${ls.map((l) => `<span class='st${l.wu ? ' wu' : ''}'>${U(l.w, rt.S.unit)} × ${l.r}${l.wu ? ' warm-up' : ''}</span>`).join('')}</div>`,
      )
      .join('') +
    `<div class='acts'><button class='btn' data-a='mclose'>Close</button></div>`;
  byId('mveil')?.classList.add('on');
}

export function initWelcome(rt: AppRuntime): void {
  const w = byId('wel');
  if (!w) return;
  let done = false;

  const fin = (): void => {
    if (done) return;
    done = true;
    w.classList.add('out');
    setTimeout(() => w.remove(), 700);
  };

  const showName = (): void => {
    const wn = byId('wn');
    const wqt = byId('wqt');
    const wau = byId('wau');
    if (wn) wn.textContent = rt.S.name ?? '';
    const q = QT[Math.floor(Math.random() * QT.length)];
    if (q) {
      if (wqt) wqt.textContent = `“${q[0]}”`;
      if (wau) wau.textContent = q[1];
    }
    w.classList.remove('s1', 'ask');
    w.classList.add('s2');
    setTimeout(fin, 4000);
  };

  w.classList.add('s1');
  setTimeout(() => {
    if (rt.S.name) {
      showName();
    } else {
      w.classList.remove('s1');
      w.classList.add('ask');
      setTimeout(() => byId<HTMLInputElement>('wi')?.focus(), 500);
    }
  }, 1500);

  const wq = byId<HTMLFormElement>('wq');
  if (wq) {
    wq.onsubmit = (e: SubmitEvent): void => {
      e.preventDefault();
      const wi = byId<HTMLInputElement>('wi');
      const v = (wi?.value ?? '').trim().slice(0, 24);
      if (!v) return;
      rt.S.name = v;
      save(rt);
      showName();
    };
  }

  w.onclick = (e: MouseEvent): void => {
    const target = e.target;
    if (rt.S.name && !(target instanceof Element && target.closest('form'))) {
      fin();
    }
  };
}

export function clearSuggestions(): void {
  qsa('.sug').forEach((x) => x.remove());
}
