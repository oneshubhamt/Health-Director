/**
 * The composition root: the one module that wires the data layer to the rest (BUILD §1). `main.ts`
 * imports it and calls `start` once Temporal is there. Loading it does nothing else, so no module it
 * imports may use Temporal while it loads: only once `start` runs.
 *
 * It starts the app: the device's database says who is using it, and their database says how it looks.
 * The page's root element, set from the startup mirror by the early boot script, is then set again from
 * that truth, and `data-start` says what start-up found. The mirror's look stays only where there is no
 * truth to replace it, and the page names no profile the device's database has not confirmed. When
 * another tab changes this person's settings, they are read again and applied. Package 1.3 adds the
 * first run and the screens.
 */

import type { ProfileId } from './domain/profile-id.ts';
import { completeSettings } from './domain/settings.ts';
import { paintFromSettings, type FirstPaint } from './core/first-paint.ts';
import { ErrorLog } from './app/diagnostics.ts';
import { startUp, type StartUp } from './app/start-up.ts';
import { browserEnvironment } from './data/environment.ts';
import { createStorage } from './data/storage.ts';
import { applyFirstPaint, readFirstPaint } from './ui/kit/first-paint.ts';
import { renderShell } from './ui/shell.ts';

type Ready = Extract<StartUp, { readonly status: 'ready' }>;

/** Reads the person's settings again and puts them on the page. */
async function follow(page: HTMLElement, shell: HTMLElement, started: Ready, firstPaint: FirstPaint): Promise<void> {
  const snapshot = await started.person.read((tx) => tx.settings());
  const settings = completeSettings(snapshot.entries);
  if (settings === null) return;
  applyFirstPaint(page, paintFromSettings(settings, started.profile.id, firstPaint.mirror));
  renderShell(shell, settings.lang);
}

/** Keeps the first paint's look, but names only the profile start-up confirmed (or none). */
function confirmOnly(page: HTMLElement, firstPaint: FirstPaint, profile: ProfileId | null): void {
  applyFirstPaint(page, { ...firstPaint, profileScope: profile });
}

export async function start(): Promise<void> {
  const page = document.documentElement;
  const container = document.getElementById('app');
  if (container === null) throw new Error('The page has no #app element.');

  const environment = browserEnvironment();
  const storage = createStorage(environment);
  const errors = new ErrorLog();
  const firstPaint = readFirstPaint(page);

  renderShell(container, firstPaint.lang);
  try {
    const started = await startUp(storage);
    if (started.status === 'ready' && started.settings !== null) {
      applyFirstPaint(page, paintFromSettings(started.settings, started.profile.id, firstPaint.mirror));
      renderShell(container, started.settings.lang);
      storage.onNotice((notice) => {
        if (notice.database !== 'person' || notice.profile !== started.profile.id || !notice.stores.includes('settings')) return;
        follow(page, container, started, firstPaint).catch((error: unknown) => {
          errors.record('follow', error, environment.now());
        });
      });
    } else {
      confirmOnly(page, firstPaint, started.status === 'ready' ? started.profile.id : null);
    }
    // Set last: it says the page now shows what start-up found.
    page.dataset['start'] = started.status;
  } catch (error) {
    errors.record('start-up', error, environment.now());
    confirmOnly(page, firstPaint, null);
    page.dataset['start'] = 'error';
  }
}
