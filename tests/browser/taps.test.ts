/**
 * The tap-response budget (BUILD §3: "Any tap to a visible response, under 0.1 second"), measured in
 * Chromium with the CPU slowed four times, as on a phone. For each kind of control the app has, from the
 * tap (its event's time) to the first frame after the page shows its answer: a first-run button (the
 * next step), a tab (its screen drawn, fetched the first time), a setting (the look changed) and Undo
 * (the undo line answered). Each is tapped three times in fresh pages and the middle time counts; the
 * slowest control is judged against the budget, by the budget harness's own `judge`.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BrowserContext, Page } from 'playwright';
import { PERFORMANCE_BUDGETS } from '../../contracts/performance-budgets.ts';
import { judge } from '../../tools/budgets.ts';
import type { NewPerson } from './harness.ts';
import { journey, makePerson, openApp, openHarness } from './pages.ts';

const OWNER: NewPerson = { name: 'Owner', lang: 'en', presentation: 'everything', theme: 'auto', scale: 1 };
const PHONE_SLOWDOWN = 4;
const TRIES = 3;

/** Slows the page's CPU as on a phone. */
async function slowed(context: BrowserContext, page: Page): Promise<void> {
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: PHONE_SLOWDOWN });
}

/** What the page shows once it has answered: an element with an attribute's value, or an element gone. */
type Answer =
  | { readonly selector: string; readonly attribute: string; readonly equals: string }
  | { readonly selector: string; readonly gone: true };

/**
 * Taps `selector`, and gives the time from the tap to the first frame painted after `answer` holds.
 * The watch is set up in the page before the tap, so nothing is missed between them.
 */
async function tapTime(page: Page, selector: string, answer: Answer): Promise<number> {
  await page.evaluate((expected) => {
    const holds = (): boolean => {
      const found = document.querySelector(expected.selector);
      if ('gone' in expected) return found === null;
      return found?.getAttribute(expected.attribute) === expected.equals;
    };
    const timing = new Promise<number>((resolve) => {
      addEventListener(
        'pointerdown',
        (event) => {
          const tapped = event.timeStamp;
          const check = (): void => {
            if (!holds()) {
              requestAnimationFrame(check);
              return;
            }
            // The frame after this one is painted with the answer in it.
            requestAnimationFrame(() => {
              setTimeout(() => {
                resolve(performance.now() - tapped);
              }, 0);
            });
          };
          check();
        },
        { capture: true, once: true },
      );
    });
    Reflect.set(window, 'tapTiming', timing);
  }, answer);
  await page.tap(selector);
  return page.evaluate(async () => {
    const timing: unknown = Reflect.get(window, 'tapTiming');
    if (!(timing instanceof Promise)) throw new Error('No tap was watched.');
    const value: unknown = await timing;
    if (typeof value !== 'number') throw new Error('The tap time is not a number.');
    return value;
  });
}

function middle(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
}

async function openOwner(context: BrowserContext, hash: string): Promise<Page> {
  const page = await openApp(context, { hash });
  await page.waitForSelector(`main[data-screen="${hash.slice(2)}"]`);
  await slowed(context, page);
  return page;
}

describe('the tap-response budget', () => {
  it('answers every kind of tap within the budget on a slowed CPU', async (t) => {
    const times = new Map<string, number[]>();
    const note = (control: string, value: number): void => {
      times.set(control, [...(times.get(control) ?? []), value]);
    };
    const options = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };

    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      await journey(async (context) => {
        const page = await openApp(context);
        await slowed(context, page);
        note('first-run language', await tapTime(page, '#first-run-hi', { selector: 'main', attribute: 'data-screen', equals: 'first-run-who' }));
      }, options);

      await journey(async (context) => {
        const harness = await openHarness(context);
        await makePerson(harness, OWNER);
        await harness.close();
        const today = await openOwner(context, '#/today');
        note('tab, first open', await tapTime(today, '#tab-body', { selector: 'main', attribute: 'data-screen', equals: 'body' }));
        const settings = await openOwner(context, '#/settings');
        note('setting', await tapTime(settings, 'label[for="theme-dark"]', { selector: 'html', attribute: 'data-theme', equals: 'dark' }));
        await settings.waitForSelector('#undo');
        note('undo', await tapTime(settings, '#undo', { selector: '#undo', gone: true }));
      }, options);
    }

    const budget = PERFORMANCE_BUDGETS.tapResponse;
    const medians = [...times].map(([control, values]) => [control, middle(values)] as const);
    for (const [control, value] of medians) t.diagnostic(`${control}: ${value.toFixed(1)} ms (tries ${String(times.get(control)?.map((v) => Math.round(v)))})`);
    assert.equal(medians.length, 4, 'every kind of control was measured');
    const slowest = Math.max(...medians.map(([, value]) => value));
    const verdict = judge(budget, slowest);
    t.diagnostic(`tapResponse: ${slowest.toFixed(1)} of ${String(budget.limit)} ${budget.unit}`);
    assert.ok(verdict.within, `the slowest tap took ${slowest.toFixed(1)} ms; the budget is ${String(budget.limit)} ms`);
  });
});
