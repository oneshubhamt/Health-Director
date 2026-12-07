/**
 * The composition root: the one module that wires the data layer to the rest (BUILD §1). `main.ts`
 * imports it and calls `start` once Temporal is there, or its fallback could not be fetched. Loading it
 * does nothing else, so no module it imports may use Temporal while it loads: only once `start` runs.
 *
 * It starts the app:
 *
 * 1. The start-up capability check names any feature the browser lacks, before anything opens storage.
 * 2. The device's database says who is using the app, and their database says how it looks. The page's
 *    root element, set from the startup mirror by the early boot script, is set again from that truth,
 *    and `data-start` says what start-up found. The page names no profile the device's database has not
 *    confirmed.
 * 3. What start-up found is shown: the person's app (`ui/shell.ts`), the first run, a choice of person,
 *    or a plain line saying what went wrong. After a first run or a choice, start-up runs again, so the
 *    app always starts the one way.
 * 4. When another tab changes this person's data, the screen that needs it is drawn again.
 */

import type { ProfileId } from './domain/profile-id.ts';
import type { DeviceStore } from './domain/store.ts';
import { timeZoneOf } from './domain/time.ts';
import { paintFromSettings, type FirstPaint } from './core/first-paint.ts';
import { ErrorLog } from './app/diagnostics.ts';
import { createProfile } from './app/profiles.ts';
import { Session } from './app/session.ts';
import { startUp, type StartUp } from './app/start-up.ts';
import { storageFeatures } from './data/capabilities.ts';
import { browserEnvironment, type StorageEnvironment } from './data/environment.ts';
import { createStorage, type Storage } from './data/storage.ts';
import { browserFeatures, missingFeatures } from './ui/kit/capabilities.ts';
import { applyFirstPaint, readFirstPaint } from './ui/kit/first-paint.ts';
import { wordsFor } from './ui/kit/words/words.ts';
import { showFirstRun } from './ui/first-run.ts';
import { AppShell } from './ui/shell.ts';
import { showChoose, showCleared, showError, showSettingsProblem, showStopped, showUnsupported } from './ui/start-screens.ts';

interface App {
  readonly page: HTMLElement;
  readonly container: HTMLElement;
  readonly environment: StorageEnvironment;
  readonly storage: Storage;
  readonly errors: ErrorLog;
  readonly firstPaint: FirstPaint;
}

type Ready = Extract<StartUp, { readonly status: 'ready' }>;

/** Keeps the first paint's look, but names only the profile start-up confirmed (or none). */
function confirmOnly(page: HTMLElement, firstPaint: FirstPaint, profile: ProfileId | null): void {
  applyFirstPaint(page, { ...firstPaint, profileScope: profile });
}

function report(app: App, where: string, error: unknown): void {
  app.errors.record(where, error, app.environment.now());
}

function retry(): void {
  window.location.reload();
}

/** Starts again from the device's database, after the device's list changed (a first run, a choice). */
function again(app: App, device: DeviceStore): void {
  device.close();
  begin(app).catch((error: unknown) => {
    report(app, 'start-up', error);
  });
}

function firstRun(app: App, device: DeviceStore): void {
  confirmOnly(app.page, app.firstPaint, null);
  showFirstRun({
    page: app.page,
    container: app.container,
    firstPaint: app.firstPaint,
    create: async (lang, preset, name) => {
      try {
        const timeZone = timeZoneOf(Temporal.Now.timeZoneId());
        const made = await createProfile(
          app.storage,
          device,
          { name, lang, presentation: preset.id, timeZone, scale: preset.scale },
          app.environment.now(),
          app.environment.randomHex,
        );
        made.person.close();
      } catch (error) {
        report(app, 'first run', error);
        throw error;
      }
      again(app, device);
    },
  });
}

async function showPerson(app: App, started: Ready): Promise<void> {
  const { page, container, firstPaint } = app;
  const words = wordsFor(started.settings?.lang ?? firstPaint.lang);
  if (started.settings === null) {
    confirmOnly(page, firstPaint, started.profile.id);
    showSettingsProblem(container, words, started.held.length > 0);
    return;
  }
  applyFirstPaint(page, paintFromSettings(started.settings, started.profile.id, firstPaint.mirror));
  const session = new Session({
    storage: app.storage,
    person: started.person,
    profile: started.profile,
    now: () => app.environment.now(),
    errors: app.errors,
  });
  const shell = new AppShell(
    {
      page,
      container,
      session,
      profile: started.profile,
      mirror: firstPaint.mirror,
      notices: started.notices,
      report: (where, error) => {
        report(app, where, error);
      },
    },
    started.settings,
  );
  app.storage.onNotice((notice) => {
    if (notice.database !== 'person' || notice.profile !== started.profile.id) return;
    if (!notice.stores.includes('settings') && !shell.needsAny(notice.stores)) return;
    shell.follow().catch((error: unknown) => {
      report(app, 'follow', error);
    });
  });
  await shell.start();
}

async function show(app: App, started: StartUp): Promise<void> {
  const words = wordsFor(app.firstPaint.lang);
  switch (started.status) {
    case 'ready':
      await showPerson(app, started);
      return;
    case 'first-run':
      firstRun(app, started.device);
      return;
    case 'choose':
      confirmOnly(app.page, app.firstPaint, null);
      showChoose(app.container, words, started.profiles, (id) => {
        started.device.setActive(id).then(
          () => {
            again(app, started.device);
          },
          (error: unknown) => {
            report(app, 'choose', error);
          },
        );
      });
      return;
    case 'cleared':
      confirmOnly(app.page, app.firstPaint, null);
      showCleared(app.container, words, () => {
        firstRun(app, started.device);
      });
      return;
    case 'stopped':
      confirmOnly(app.page, app.firstPaint, null);
      showStopped(app.container, words, started.reason, retry);
      return;
  }
}

async function begin(app: App): Promise<void> {
  try {
    const started = await startUp(app.storage);
    await show(app, started);
    // Set last: it says the page now shows what start-up found.
    app.page.dataset['start'] = started.status;
  } catch (error) {
    report(app, 'start-up', error);
    confirmOnly(app.page, app.firstPaint, null);
    showError(app.container, wordsFor(app.firstPaint.lang), retry);
    app.page.dataset['start'] = 'error';
  }
}

export async function start(): Promise<void> {
  const page = document.documentElement;
  const container = document.getElementById('app');
  if (container === null) throw new Error('The page has no #app element.');
  const firstPaint = readFirstPaint(page);

  const missing = missingFeatures({ ...storageFeatures(), ...browserFeatures() });
  if (missing.length > 0) {
    confirmOnly(page, firstPaint, null);
    showUnsupported(container, wordsFor(firstPaint.lang), missing);
    page.dataset['start'] = 'unsupported';
    return;
  }

  const environment = browserEnvironment();
  await begin({ page, container, environment, storage: createStorage(environment), errors: new ErrorLog(), firstPaint });
}
