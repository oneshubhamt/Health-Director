import { K, U, esc, iso, mmss, shift, today, tIdx } from '../core/format.ts';
import { matchQuickExercise, parseQuickLog, streak } from '../core/metrics.ts';
import { allLogs, save, wsOn, type AppRuntime } from '../core/state.ts';
import { parseBackupState } from '../core/storage.ts';
import { LIBL } from '../data/exercises.ts';
import { PARENT_ENTRIES, isMuscleGroup } from '../data/muscles.ts';
import type {
  BiologicalSex,
  BodyEntry,
  BodyMetricKey,
  LiftMetricKey,
  MapMode,
  MapView,
  NavTab,
  ThemeMode,
  WeightUnit,
  WorkoutLog,
} from '../types.ts';
import { renderBody, renderStd } from './body-standards.ts';
import { initChartDefaults } from './charts.ts';
import { byId, getData, qsa } from './dom.ts';
import { renderLifts } from './lifts.ts';
import {
  addSetFromSheet,
  clearSuggestions,
  editSet,
  initWelcome,
  logSet,
  openDay,
  openFinish,
  openMuscle,
  openSheet,
  plates,
  renderMuscle,
  showSug,
  syncSheet,
  tickRest,
} from './modals.ts';
import { renderMore } from './more.ts';
import { flexM, intro } from './muscle-map.ts';
import { applyTheme, burst, isDark, toast } from './theme.ts';
import { addPlan, planSug, renderPlan, renderToday, setT, swap } from './today-plan.ts';

function isNavTab(v: string | undefined): v is NavTab {
  return v === 'today' || v === 'lifts' || v === 'body' || v === 'more';
}

function isLiftMetric(v: string | undefined): v is LiftMetricKey {
  return v === 'top' || v === 'vol' || v === 'orm';
}

function isBodyMetric(v: string | undefined): v is BodyMetricKey {
  return v === 'bw' || v === 'waist' || v === 'chest' || v === 'arm';
}

function isWeightUnit(v: string | undefined): v is WeightUnit {
  return v === 'kg' || v === 'lb';
}

function isThemeMode(v: string | undefined): v is ThemeMode {
  return v === 'auto' || v === 'light' || v === 'dark';
}

function isSex(v: string | undefined): v is BiologicalSex {
  return v === 'm' || v === 'f';
}

function isMapView(v: string | undefined): v is MapView {
  return v === 'F' || v === 'B';
}

function isMapMode(v: string | undefined): v is MapMode {
  return v === 'vol' || v === 'rec';
}

export function renderTop(rt: AppRuntime): void {
  const dt = byId('dt');
  if (dt) {
    dt.textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
  const s = streak(allLogs(rt.S));
  const fl = byId('fl');
  if (fl) {
    fl.hidden = !s;
    fl.textContent = `🔥 ${s}${s === 1 ? ' week' : ' weeks'}`;
  }
  const lw = byId('lw');
  if (lw) lw.textContent = `Weight (${rt.S.unit})`;
  plates(rt);
}

export function renderBar(rt: AppRuntime): void {
  const b = byId('wbar');
  if (!b) return;
  const on = wsOn(rt.S) && rt.tab !== 'today';
  b.hidden = !on;
  document.body.classList.toggle('wk', on);
  if (!on || !rt.S.ws) return;
  const label = rt.cn || rt.S.plan[tIdx()]?.t || 'Workout';
  b.innerHTML = `<button class='wb' data-a='wgo'><i></i><span class='wn'>${esc(label)}</span><b id='wt'>${mmss(Date.now() - rt.S.ws.start)}</b></button><button class='btn' data-a='fin'>Finish</button>`;
}

export function render(rt: AppRuntime): void {
  applyTheme(rt.S.theme);
  renderTop(rt);
  rt.NAMES = Object.keys(rt.S.ex);
  renderToday(rt);
  renderPlan(rt);
  renderLifts(rt);
  renderBody(rt);
  renderStd(rt);
  renderMore(rt);
  renderBar(rt);
}

export function go(rt: AppRuntime, t: NavTab): void {
  rt.tab = t;
  (['today', 'train', 'lifts', 'body', 'more'] as const).forEach((x) => {
    const pane = byId(`p-${x}`);
    if (pane) pane.hidden = x !== t && !(t === 'today' && x === 'train');
  });
  qsa('#nav button').forEach((b) => {
    b.setAttribute('aria-selected', String(getData(b, 't') === t));
  });
  const fab = byId('fab');
  if (fab) fab.hidden = t === 'today' || t === 'body' || t === 'more';
  window.scrollTo(0, 0);
  if (t === 'today') intro();
  renderBar(rt);
}

function demo(rt: AppRuntime): void {
  const t = new Date();
  (
    [
      ['Bench Press', 'Chest', 60, 2.5],
      ['Squat', 'Quads', 80, 5],
      ['Deadlift', 'Back', 100, 5],
      ['Overhead Press', 'Shoulders', 35, 1.25],
      ['Barbell Curl', 'Biceps', 20, 1],
    ] as const
  ).forEach(([n, g, w0, inc], j) => {
    const logs: WorkoutLog[] = [
      {
        d: iso(new Date(t.getTime() - 9 * 5 * 864e5 - j * 864e5)),
        w: w0 * 0.6,
        r: 8,
        wu: 1,
      },
    ];
    for (let k = 0; k < 10; k++) {
      const dt = new Date(t);
      dt.setDate(t.getDate() - (9 - k) * 5 - j);
      const w = w0 + k * inc - (k % 4 === 3 ? inc : 0);
      for (let s = 0; s < 3; s++) {
        logs.push({ d: iso(dt), w, r: 10 - s - (k % 3), rpe: 7 + (s % 3) });
      }
    }
    rt.S.ex[n] = { g, logs };
  });
  if (!Object.keys(rt.S.plan).length) {
    rt.S.plan = {
      0: { t: 'Push', x: ['Bench Press', 'Overhead Press'] },
      2: { t: 'Pull', x: ['Deadlift', 'Barbell Curl'] },
      4: { t: 'Legs', x: ['Squat'] },
    };
  }
  if (!rt.S.body.length) {
    for (let k = 0; k < 8; k++) {
      rt.S.body.push({
        d: shift(today(), -(7 - k) * 7),
        bw: Math.round((82 - k * 0.6) * 10) / 10,
        waist: Math.round((88 - k * 0.5) * 10) / 10,
      });
    }
  }
  save(rt);
  render(rt);
}

function quick(rt: AppRuntime, t: string): void {
  const parsed = parseQuickLog(t);
  if (!parsed) {
    toast(rt, 'Try: bench 60 x 8');
    return;
  }
  const all = [...new Set([...Object.keys(rt.S.ex), ...LIBL.map((x) => x[0])])];
  const hit = matchQuickExercise(parsed.query, all);
  if (!hit) {
    toast(rt, `No exercise matches ${parsed.query}`);
    return;
  }
  for (let i = 0; i < parsed.sets; i++) {
    logSet(rt, hit, parsed.weight, parsed.reps, () => render(rt));
  }
}

function mic(rt: AppRuntime): void {
  const R = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!R) {
    toast(rt, 'Voice input is not supported here');
    return;
  }
  const r = new R();
  r.lang = navigator.language || 'en-US';
  r.onresult = (e) => {
    const t = e.results[0]?.[0]?.transcript ?? '';
    const qi = byId<HTMLInputElement>('qi');
    if (qi) qi.value = t;
    quick(rt, t);
  };
  r.onerror = () => toast(rt, 'Could not hear that');
  try {
    r.start();
    toast(rt, 'Listening...');
  } catch {
    // Ignore errors when recognition cannot start.
  }
}

function bindEvents(rt: AppRuntime): void {
  setInterval(() => {
    const t = byId('wt');
    if (t && wsOn(rt.S) && rt.S.ws) {
      t.textContent = mmss(Date.now() - rt.S.ws.start);
    }
  }, 1000);

  const wbar = byId('wbar');
  if (wbar) {
    wbar.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-a]');
      if (!b) return;
      if (getData(b, 'a') === 'fin') openFinish(rt);
      else go(rt, 'today');
    };
  }

  document.addEventListener('input', (e: Event) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.classList.contains('sx') && target instanceof HTMLInputElement) showSug(rt, target);
    if (target.id === 'fn') syncSheet(rt);
    if (target.id === 'fw') plates(rt);
    if (target.id === 'lq') renderLifts(rt);
  });

  document.addEventListener('focusin', (e: Event) => {
    const target = e.target;
    if (target instanceof HTMLInputElement && target.classList.contains('sx')) {
      showSug(rt, target);
    }
  });

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    const target = e.target;
    if (e.key !== 'Enter' || !(target instanceof HTMLInputElement)) return;
    if (target.id === 'pa') {
      e.preventDefault();
      addPlan(rt, target.value);
    } else if (target.id === 'qi') {
      e.preventDefault();
      quick(rt, target.value);
    }
  });

  document.addEventListener('click', (e: MouseEvent) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const o = target.closest('.opt');
    const pVal = getData(o, 'p');
    if (o && pVal !== undefined) {
      const w = o.closest('.sw');
      const i = w?.querySelector<HTMLInputElement>('.sx');
      if (i) {
        i.value = pVal;
        if (i.id === 'fn') {
          const gVal = getData(o, 'g');
          const fg = byId<HTMLSelectElement>('fg');
          if (gVal && fg) fg.value = gVal;
          syncSheet(rt);
          byId<HTMLInputElement>('fw')?.focus();
        } else if (i.id === 'pa') {
          addPlan(rt, pVal);
        }
      }
      clearSuggestions();
    } else if (!target.classList.contains('sx')) {
      clearSuggestions();
    }
  });

  const fg = byId<HTMLSelectElement>('fg');
  if (fg) {
    fg.innerHTML = PARENT_ENTRIES.map(
      ([k, v]) => `<optgroup label='${k}'>${v.map((g) => `<option>${g}</option>`).join('')}</optgroup>`,
    ).join('');
    fg.onchange = () => syncSheet(rt);
  }

  const nav = byId('nav');
  if (nav) {
    nav.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-t]');
      const t = getData(b, 't');
      if (isNavTab(t)) go(rt, t);
    };
  }

  const fab = byId('fab');
  if (fab) fab.onclick = () => openSheet(rt);

  const addBtn = byId('add');
  if (addBtn) addBtn.onclick = () => addSetFromSheet(rt, () => render(rt));

  const doneBtn = byId('done');
  if (doneBtn) {
    doneBtn.onclick = () => {
      byId('veil')?.classList.remove('on');
      clearSuggestions();
    };
  }

  const veil = byId('veil');
  if (veil) {
    veil.onclick = (e: MouseEvent): void => {
      if (e.target instanceof Element && e.target.id === 'veil') {
        e.target.classList.remove('on');
      }
    };
  }

  const rest = byId('rest');
  if (rest) {
    rest.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-r]');
      if (!b) return;
      const v = Number(getData(b, 'r'));
      if (!v) {
        rt.tEnd = 0;
        clearInterval(rt.ti);
        rest.classList.remove('on');
        return;
      }
      rt.S.rest = Math.max(15, rt.S.rest + v);
      rt.tEnd += v * 1000;
      save(rt);
      tickRest(rt);
    };
  }

  const plan = byId('plan');
  if (plan) {
    plan.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      const p = rt.S.plan[rt.selDay] ?? (rt.S.plan[rt.selDay] = { t: '', x: [] });
      if (a === 'day') {
        rt.selDay = Number(getData(b, 'i'));
        renderPlan(rt);
      } else if (a === 'plog') {
        const idx = Number(getData(b, 'n'));
        openSheet(rt, p.x[idx]);
      } else if (a === 'prm') {
        const idx = Number(getData(b, 'n'));
        p.x.splice(idx, 1);
        save(rt);
        renderPlan(rt);
      } else if (a === 'padd') {
        addPlan(rt, byId<HTMLInputElement>('pa')?.value ?? '');
      } else if (a === 'pg') {
        const g = getData(b, 'g') ?? '';
        rt.pg = rt.pg === g ? '' : g;
        renderPlan(rt);
      } else if (a === 'ppick') {
        const n = getData(b, 'n');
        if (n === undefined) return;
        const i = p.x.indexOf(n);
        if (i < 0) p.x.push(n);
        else p.x.splice(i, 1);
        save(rt);
        renderPlan(rt);
      }
    };
    plan.onchange = (e: Event): void => {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.id === 'pt') {
        const p = rt.S.plan[rt.selDay] ?? (rt.S.plan[rt.selDay] = { t: '', x: [] });
        p.t = target.value.trim();
        save(rt);
      }
    };
  }

  const grid = byId('grid');
  if (grid) {
    grid.addEventListener('click', (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const top = target.closest('.card .top');
      if (top) {
        const c = top.closest('.card');
        const n = getData(c, 'n');
        if (c && n !== undefined) {
          if (rt.openC.has(n)) rt.openC.delete(n);
          else rt.openC.add(n);
          c.classList.toggle('open');
        }
      }
    });

    grid.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      if (a === 'demo') {
        demo(rt);
        return;
      }
      if (a === 'lg') {
        rt.lg = getData(b, 'g') ?? '';
        renderLifts(rt);
        return;
      }
      const idx = Number(getData(b, 'i'));
      const n = rt.NAMES[idx];
      if (!n) return;
      const ex = rt.S.ex[n];
      if (a === 'elast' && ex) {
        editSet(rt, n, ex.logs.length - 1);
      } else if (a === 'm') {
        const m = getData(b, 'm');
        if (isLiftMetric(m)) {
          rt.metric[n] = m;
          rt.armed = null;
          renderLifts(rt);
        }
      } else if (a === 'log') {
        openSheet(rt, n);
      } else if (a === 'undo' && ex) {
        ex.logs.pop();
        if (!ex.logs.length) delete rt.S.ex[n];
        rt.armed = null;
        save(rt);
        render(rt);
      } else if (a === 'del') {
        if (rt.armed === idx) {
          delete rt.S.ex[n];
          rt.armed = null;
          save(rt);
          render(rt);
        } else {
          rt.armed = idx;
          renderLifts(rt);
        }
      }
    };
  }

  const bodyEl = byId('body');
  if (bodyEl) {
    bodyEl.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      if (a === 'bm') {
        const m = getData(b, 'm');
        if (isBodyMetric(m)) {
          rt.bm = m;
          renderBody(rt);
        }
      } else if (a === 'bundo') {
        rt.S.body.pop();
        save(rt);
        render(rt);
      } else if (a === 'bsave') {
        const g = (id: string): number => parseFloat(byId<HTMLInputElement>(id)?.value ?? '');
        const x: BodyEntry = { d: byId<HTMLInputElement>('bd')?.value || today() };
        const bw = g('bb');
        const waist = g('bwa');
        const chest = g('bch');
        const arm = g('bar');
        if (bw > 0) x.bw = K(bw, rt.S.unit);
        if (waist > 0) x.waist = waist;
        if (chest > 0) x.chest = chest;
        if (arm > 0) x.arm = arm;
        if (Object.keys(x).length < 2) {
          toast(rt, 'Enter at least one measurement');
          return;
        }
        rt.S.body.push(x);
        save(rt);
        render(rt);
        toast(rt, 'Entry saved');
      }
    };
  }

  const moreEl = byId('p-more');
  if (moreEl) {
    moreEl.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      if (a === 'hday') {
        const d = getData(b, 'd');
        if (d) openDay(rt, d);
      } else if (a === 'unit') {
        const u = getData(b, 'u');
        if (isWeightUnit(u)) {
          rt.S.unit = u;
          save(rt);
          render(rt);
        }
      } else if (a === 'theme') {
        const u = getData(b, 'u');
        if (isThemeMode(u)) {
          rt.S.theme = u;
          save(rt);
          render(rt);
        }
      } else if (a === 'copy') {
        const t = byId<HTMLTextAreaElement>('bk');
        if (!t) return;
        t.select();
        try {
          navigator.clipboard.writeText(t.value).then(
            () => toast(rt, 'Backup copied'),
            () => toast(rt, 'Press and hold to copy the selected text'),
          );
        } catch {
          toast(rt, 'Press and hold to copy the selected text');
        }
      } else if (a === 'restore') {
        try {
          const bk = byId<HTMLTextAreaElement>('bk');
          rt.S = parseBackupState(bk?.value ?? '');
          save(rt);
          render(rt);
          toast(rt, 'Backup restored');
        } catch {
          toast(rt, 'That text is not a valid backup');
        }
      }
    };

    moreEl.addEventListener('change', (e: Event) => {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.id === 'nm') {
        rt.S.name = target.value.trim().slice(0, 24);
        save(rt);
      }
    });
  }

  window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => render(rt));

  const pToday = byId('p-today');
  if (pToday) {
    pToday.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const m = target.closest('[data-mg]');
      if (m) {
        const mg = getData(m, 'mg');
        if (mg && isMuscleGroup(mg)) {
          flexM(mg, () => openMuscle(rt, mg));
        }
        return;
      }
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      const xs = rt.S.plan[tIdx()]?.x ?? [];
      const i = xs.indexOf(rt.cn);
      if (a === 's') {
        const k = getData(b, 'k');
        const delta = Number(getData(b, 'd'));
        const st = k === 'w' ? (rt.S.unit === 'lb' ? 5 : 2.5) : 1;
        const v = Math.max(0, Math.round(((k === 'w' ? rt.tw : rt.tr) + delta * st) * 100) / 100);
        if (k === 'w') rt.tw = v;
        else rt.tr = v;
        const ip = byId<HTMLInputElement>(`t${k ?? ''}`);
        if (ip) {
          ip.value = String(v);
          ip.classList.remove('bump');
          void ip.offsetWidth;
          ip.classList.add('bump');
        }
      } else if (a === 'tlogset') {
        logSet(rt, rt.cn, rt.tw, rt.tr, () => render(rt));
      } else if (a === 'trep') {
        const w = (rt.S.ex[rt.cn]?.logs ?? []).filter((l) => l.d === today() && !l.wu);
        const l = w[w.length - 1];
        if (l) logSet(rt, rt.cn, U(l.w, rt.S.unit), l.r, () => render(rt));
      } else if (a === 'tsel') {
        const idx = Number(getData(b, 'n'));
        rt.cn = xs[idx] ?? '';
        setT(rt, rt.cn);
        renderToday(rt);
        swap();
      } else if (a === 'tnext' || a === 'tprev') {
        if (xs.length) {
          rt.cn = xs[(i + (a === 'tnext' ? 1 : xs.length - 1)) % xs.length] ?? '';
          setT(rt, rt.cn);
          renderToday(rt);
          swap();
        }
      } else if (a === 'tplan') {
        byId('plan')?.scrollIntoView({ behavior: 'smooth' });
      } else if (a === 'mv') {
        const v = getData(b, 'v');
        if (isMapView(v)) {
          rt.mv = v;
          renderToday(rt);
          intro();
        }
      } else if (a === 'mm') {
        const v = getData(b, 'v');
        if (isMapMode(v)) {
          rt.mm = v;
          renderToday(rt);
          intro();
        }
      } else if (a === 'rplan') {
        planSug(rt, rt.RG, () => render(rt));
      } else if (a === 'eset') {
        editSet(rt, rt.cn, Number(getData(b, 'i')));
      } else if (a === 'qgo') {
        quick(rt, byId<HTMLInputElement>('qi')?.value ?? '');
      } else if (a === 'qmic') {
        mic(rt);
      } else if (a === 'fin') {
        openFinish(rt);
      } else if (a === 'tlog') {
        openSheet(rt);
      }
    };

    pToday.oninput = (e: Event): void => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (target.id === 'tw') rt.tw = parseFloat(target.value) || 0;
      if (target.id === 'tr') rt.tr = parseInt(target.value, 10) || 0;
    };

    pToday.onkeydown = (e: KeyboardEvent): void => {
      const target = e.target;
      if ((e.key === 'Enter' || e.key === ' ') && target instanceof Element) {
        const mg = getData(target, 'mg');
        if (mg && isMuscleGroup(mg)) {
          e.preventDefault();
          openMuscle(rt, mg);
        }
      }
    };
  }

  const mveil = byId('mveil');
  if (mveil) {
    mveil.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.id === 'mveil') {
        target.classList.remove('on');
        return;
      }
      const b = target.closest('[data-a]');
      if (!b) return;
      const a = getData(b, 'a');
      if (a === 'mclose') {
        mveil.classList.remove('on');
      } else if (a === 'es') {
        const k = getData(b, 'k');
        const delta = Number(getData(b, 'd'));
        const i = byId<HTMLInputElement>(`e${k ?? ''}`);
        const st = k === 'w' ? (rt.S.unit === 'lb' ? 5 : 2.5) : 1;
        if (i) {
          i.value = String(Math.max(0, Math.round((Number(i.value) + delta * st) * 100) / 100));
        }
      } else if (a === 'esave') {
        if (!rt.ed) return;
        const l = rt.S.ex[rt.ed.n]?.logs[rt.ed.i];
        const ew = byId<HTMLInputElement>('ew');
        const er = byId<HTMLInputElement>('er');
        const ewu = byId<HTMLSelectElement>('ewu');
        if (!l || !ew || !er || !ewu) return;
        const w = parseFloat(ew.value);
        const r = parseInt(er.value, 10);
        if (!(w >= 0) || !(r > 0)) {
          toast(rt, 'Set weight and reps');
          return;
        }
        l.w = K(w, rt.S.unit);
        l.r = r;
        if (ewu.value === 'w') l.wu = 1;
        else delete l.wu;
        save(rt);
        render(rt);
        mveil.classList.remove('on');
        toast(rt, 'Set updated');
      } else if (a === 'edel') {
        if (!rt.ed) return;
        const ex = rt.S.ex[rt.ed.n];
        if (!ex) return;
        ex.logs.splice(rt.ed.i, 1);
        if (!ex.logs.length) delete rt.S.ex[rt.ed.n];
        save(rt);
        render(rt);
        mveil.classList.remove('on');
        toast(rt, 'Set deleted');
      } else if (a === 'fkeep') {
        mveil.classList.remove('on');
      } else if (a === 'fshare') {
        if (navigator.share) {
          navigator.share({ text: rt.FIN }).catch(() => {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(rt.FIN).then(
            () => toast(rt, 'Summary copied'),
            () => toast(rt, 'Could not copy'),
          );
        }
      } else if (a === 'fend') {
        if (rt.S.ws) rt.S.ws.end = Date.now();
        save(rt);
        render(rt);
        mveil.classList.remove('on');
        burst(36);
        toast(rt, 'Workout saved. Nice work!');
      } else if (a === 'mset') {
        mveil.classList.remove('on');
        openSheet(rt, getData(b, 'n'));
      } else if (a === 'madd') {
        const d = tIdx();
        const p = rt.S.plan[d] ?? (rt.S.plan[d] = { t: '', x: [] });
        const n = getData(b, 'n');
        if (n === undefined) return;
        const i = p.x.indexOf(n);
        if (i < 0) p.x.push(n);
        else p.x.splice(i, 1);
        save(rt);
        render(rt);
        renderMuscle(rt);
      }
    };
  }

  const th = byId('th');
  if (th) {
    th.onclick = (): void => {
      rt.S.theme = isDark(rt.S.theme) ? 'light' : 'dark';
      save(rt);
      render(rt);
    };
  }

  const std = byId('std');
  if (std) {
    std.onclick = (e: MouseEvent): void => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const b = target.closest("[data-a='sex']");
      const k = getData(b, 'k');
      if (isSex(k)) {
        rt.S.sex = k;
        save(rt);
        renderStd(rt);
      }
    };
  }
}

export function bootstrapApp(rt: AppRuntime): void {
  initChartDefaults();
  bindEvents(rt);
  initWelcome(rt);
  render(rt);
  go(rt, 'today');
}
