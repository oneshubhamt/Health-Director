import type { AppRuntime } from '../core/state.ts';
import type { ThemeMode } from '../types.ts';
import { byId } from './dom.ts';

const BURST_COLORS = ['#ff5a36', '#f5a30a', '#22c55e', '#3b82f6', '#ec4899', '#c8ff3d'] as const;

export function isDark(theme: ThemeMode): boolean {
  return (
    theme === 'dark' ||
    (theme !== 'light' && window.matchMedia('(prefers-color-scheme:dark)').matches)
  );
}

export function applyTheme(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'dark' || theme === 'light') {
    root.dataset['theme'] = theme;
  } else {
    delete root.dataset['theme'];
  }
  const btn = byId('th');
  if (btn) {
    const dark = isDark(theme);
    btn.textContent = dark ? '☀' : '☾';
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
}

export function toast(rt: AppRuntime, text: string, variant?: string): void {
  const el = byId('toast');
  if (!el) return;
  el.className = `toast on${variant ? ` ${variant}` : ''}`;
  el.textContent = text;
  clearTimeout(rt.tt);
  rt.tt = setTimeout(() => el.classList.remove('on'), variant ? 3200 : 1600);
}

export function burst(count: number): void {
  const container = document.createElement('div');
  container.className = 'cf';
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    const color = BURST_COLORS[i % BURST_COLORS.length] ?? '#6d5efc';
    piece.style.cssText = `--x:${(Math.random() - 0.5) * 340}px;--y:${-140 - Math.random() * 300}px;--r:${Math.random() * 720 - 360}deg;left:${35 + Math.random() * 30}%;background:${color}`;
    container.appendChild(piece);
  }
  document.body.appendChild(container);
  setTimeout(() => container.remove(), 1400);
}
