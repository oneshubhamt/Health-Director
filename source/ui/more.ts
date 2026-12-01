import { U, esc, fmt, nice, shift, today, weekKey } from '../core/format.ts';
import { streak } from '../core/metrics.ts';
import { allLogs, type AppRuntime } from '../core/state.ts';
import { byId } from './dom.ts';

export function renderMore(rt: AppRuntime): void {
  const container = byId('p-more');
  if (!container) return;

  const w = allLogs(rt.S).filter((l) => !l.wu);
  const vol: Record<string, number> = {};
  w.forEach((l) => {
    vol[l.d] = (vol[l.d] ?? 0) + l.w * l.r;
  });
  const mx = Math.max(1, ...Object.values(vol));
  const st = shift(weekKey(today()), -77);
  const t = today();

  let cells = '';
  for (let c = 0; c < 12; c++) {
    for (let r = 0; r < 7; r++) {
      const d = shift(st, c * 7 + r);
      const v = vol[d] ?? 0;
      cells += `<i${v ? ` data-a="hday" data-d="${d}" role="button" tabindex="0"` : ''} class="${d > t ? 'f' : v ? `l${Math.ceil((v / mx) * 4)}` : ''}" title="${nice(d)}${v ? `: ${fmt(U(v, rt.S.unit))} ${rt.S.unit}` : ''}"></i>`;
    }
  }

  const sk = streak(allLogs(rt.S));
  container.innerHTML = `<div class="panel"><h2>Insights</h2><div class="tiles">
  <div class="tile"><b>${new Set(w.map((l) => l.d)).size}</b><span>Workout days</span></div><div class="tile"><b>${fmt(U(w.reduce((s, l) => s + l.w * l.r, 0), rt.S.unit))} ${rt.S.unit}</b><span>Total lifted</span></div>
  <div class="tile"><b>${sk} ${sk === 1 ? 'week' : 'weeks'}</b><span>Training streak</span></div><div class="tile"><b>${Object.keys(rt.S.ex).length}</b><span>Exercises tracked</span></div></div>
  <h3>Last 12 weeks</h3><div class="hm" role="img" aria-label="Training calendar, last 12 weeks">${cells}</div></div>
  <div class="panel"><h2>Settings</h2><label for='nm' style='margin:0 0 4px'>Your name (shown on the welcome screen)</label><input id='nm' maxlength='24' value='${esc(rt.S.name ?? '')}' autocomplete='given-name'><p class='mut' style='margin:16px 0 6px'>Theme</p><div class='seg'>${(['auto', 'light', 'dark'] as const).map((th) => `<button class='chip' data-a='theme' data-u='${th}' aria-pressed='${rt.S.theme === th}'>${(th[0] ?? '').toUpperCase() + th.slice(1)}</button>`).join('')}</div><p class='mut' style='margin:16px 0 6px'>Units</p><div class="seg"><button class="chip" data-a="unit" data-u="kg" aria-pressed="${rt.S.unit === 'kg'}">Kilograms</button><button class="chip" data-a="unit" data-u="lb" aria-pressed="${rt.S.unit === 'lb'}">Pounds</button></div>
  <p class="mut">Rest timer starts after every set: ${rt.S.rest} s. Adjust it with −15 and +15 on the timer.</p></div>
  <div class="panel"><h2>Backup</h2><p class="mut" style="margin:0 0 10px">Copy this text and keep it somewhere safe. To restore, paste a backup into the box and tap Restore.</p>
  <textarea id="bk" aria-label="Backup data" spellcheck="false">${esc(JSON.stringify(rt.S))}</textarea>
  <div class="acts"><button class="btn ghost" data-a="copy">Copy backup</button><button class="btn" data-a="restore">Restore from box</button></div></div>`;
}
