/**
 * Journeys through the screens in a real browser (STATUS, package 1.3: "Each preset opens its own
 * screens; first run works by touch and keyboard"): the app as it ships, the real data layer, Chromium.
 *
 * - First run works by touch and by keyboard, and stores nothing until a presentation is chosen.
 * - Each preset opens its own screens: its tab bar, its Today, its places; an address it does not
 *   reach goes home; back and forward move between screens.
 * - Settings change the look at once, save it, and Undo puts it back; moving to another presentation
 *   gives its screens and size.
 * - Start-up says what it found: a browser lacking a feature, data the browser removed, several
 *   people and none chosen, data a newer version saved.
 *
 * Each journey has a browser context of its own, so starts with empty storage. Any error in a page fails it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BrowserContext, Page } from 'playwright';
import { RULES } from '../../source/core/rules.ts';
import { decodeStartupMirror } from '../../source/domain/startup-mirror.ts';
import type { NewPerson } from './harness.ts';
import { journey, makePerson, openApp, openHarness, readMirror, rootOf, site, storedSettings } from './pages.ts';

const FRIEND: NewPerson = { name: 'Friend', lang: 'en', presentation: 'gym', theme: 'auto', scale: 1 };
const OWNER: NewPerson = { name: 'Owner', lang: 'en', presentation: 'everything', theme: 'auto', scale: 1 };
const MAA: NewPerson = { name: 'Maa', lang: 'hi', presentation: 'simple', theme: 'auto', scale: RULES.simpleScale };

/** Makes a person on the harness page, then opens the app on Today (or the address given). */
async function openAs(context: BrowserContext, person: NewPerson, hash?: string): Promise<{ readonly page: Page; readonly profile: string }> {
  const harness = await openHarness(context);
  const profile = await makePerson(harness, person);
  await harness.close();
  const page = await openApp(context, hash === undefined ? {} : { hash });
  assert.equal((await rootOf(page)).start, 'ready');
  return { page, profile };
}

async function screenOf(page: Page): Promise<string | null> {
  return page.locator('main').getAttribute('data-screen');
}

async function waitForScreen(page: Page, screen: string): Promise<void> {
  await page.waitForSelector(`main[data-screen="${screen}"]`);
}

/** The tab bar as shown: each tab's words and address, in order; empty when there is none. */
async function tabsOf(page: Page): Promise<readonly (readonly [string, string])[]> {
  return page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    if (!(nav instanceof HTMLElement) || nav.hidden !== false) return [];
    return [...nav.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href') ?? ''] as const);
  });
}

async function currentTab(page: Page): Promise<string | null> {
  return page.evaluate(() => document.querySelector('nav.tabs a[aria-current="page"]')?.getAttribute('data-place') ?? null);
}

async function sectionsOf(page: Page): Promise<readonly string[]> {
  return page.locator('main [data-section]').evaluateAll((sections) => sections.map((section) => section.getAttribute('data-section') ?? ''));
}

async function headingOf(page: Page): Promise<string> {
  return (await page.locator('main h1').textContent()) ?? '';
}

async function focusedId(page: Page): Promise<string> {
  return page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.id || document.activeElement.tagName : ''));
}

/** The names of this origin's IndexedDB databases. */
async function databases(page: Page): Promise<readonly string[]> {
  return page.evaluate(async () => (await indexedDB.databases()).map((database) => database.name ?? '').sort());
}

// ── First run ─────────────────────────────────────────────────────────────────────────────────

describe('first run', () => {
  it('works by touch: हिंदी, then Simple, opens her Today, with the profile, settings and mirror saved', async () => {
    await journey(
      async (context) => {
        const page = await openApp(context);
        assert.equal((await rootOf(page)).start, 'first-run');
        assert.equal(await screenOf(page), 'first-run-language');
        await page.tap('#first-run-hi');
        await waitForScreen(page, 'first-run-who');
        assert.equal((await rootOf(page)).lang, 'hi', 'the page speaks Hindi at once');
        assert.equal(await headingOf(page), 'यह किसके लिए है?');
        await page.tap('#first-run-simple');
        await page.waitForFunction(() => document.documentElement.dataset['start'] === 'ready');
        await waitForScreen(page, 'today');

        const root = await rootOf(page);
        assert.equal(root.lang, 'hi');
        assert.equal(root.presentation, 'simple');
        assert.equal(Number(root.scale), RULES.simpleScale, "Simple's text size");
        assert.ok(root.profile !== null);
        assert.deepEqual(await tabsOf(page), [], 'Simple has no tab bar');
        assert.deepEqual(await sectionsOf(page), ['day-strip', 'day-cards']);
        assert.equal(await headingOf(page), 'आज');
        assert.equal(await page.locator('#family-door').textContent(), 'परिवार के लिए');

        const mirror = decodeStartupMirror(await readMirror(page));
        assert.equal(mirror.status, 'read');
        assert.deepEqual([mirror.mirror.presentation, mirror.mirror.lang, mirror.mirror.profile], ['simple', 'hi', root.profile]);
        const harness = await openHarness(context);
        const stored = await storedSettings(harness, root.profile);
        assert.deepEqual(
          { lang: stored['lang'], presentation: stored['presentation'], scale: stored['scale'], theme: stored['theme'] },
          { lang: 'hi', presentation: 'simple', scale: RULES.simpleScale, theme: 'auto' },
        );
        assert.equal(typeof stored['timeZone'], 'string', "the device's time zone");
      },
      { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } },
    );
  });

  it('works by keyboard: Tab and Enter choose English, then Gym, and focus follows each step', async () => {
    await journey(async (context) => {
      const page = await openApp(context);
      await page.keyboard.press('Tab');
      assert.equal(await focusedId(page), 'first-run-hi');
      await page.keyboard.press('Tab');
      assert.equal(await focusedId(page), 'first-run-en');
      await page.keyboard.press('Enter');
      await waitForScreen(page, 'first-run-who');
      assert.equal(await focusedId(page), 'H1', "the step's heading takes focus");
      assert.equal(await headingOf(page), 'Who is this for?');
      // From the heading, Tab goes on to the cards, and Shift+Tab back to Back, which sits above it.
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focusedId(page), 'first-run-back');
      await page.keyboard.press('Tab');
      assert.equal(await focusedId(page), 'first-run-gym', 'the heading itself is not a stop');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => document.documentElement.dataset['start'] === 'ready');
      await waitForScreen(page, 'today');
      assert.deepEqual((await tabsOf(page)).map(([words]) => words), ['Today', 'Lifts', 'Body', 'More']);
      const root = await rootOf(page);
      assert.deepEqual([root.lang, root.presentation, Number(root.scale)], ['en', 'gym', 1]);
    });
  });

  it('stores nothing until a presentation is chosen, and Back returns to the languages', async () => {
    await journey(async (context) => {
      const page = await openApp(context);
      await page.click('#first-run-hi');
      await waitForScreen(page, 'first-run-who');
      await page.click('#first-run-back');
      await waitForScreen(page, 'first-run-language');
      assert.equal((await rootOf(page)).lang, 'en', 'back to the first paint');
      assert.equal(await focusedId(page), 'H1');
      assert.deepEqual(await databases(page), ['swasthos'], "only the device's own database, with nobody in it");
      assert.equal(await readMirror(page), null, 'no mirror is written');
      await page.reload();
      await page.waitForFunction(() => document.documentElement.dataset['start'] !== undefined);
      assert.equal((await rootOf(page)).start, 'first-run', 'still a first run');
    });
  });
});

// ── Each preset opens its own screens ─────────────────────────────────────────────────────────

describe('each preset opens its own screens', () => {
  it("Gym: today's four tabs, Today's workout, muscle map and week plan, and each tab its screen", async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, FRIEND);
      assert.deepEqual(await tabsOf(page), [
        ['Today', '#/today'],
        ['Lifts', '#/training'],
        ['Body', '#/body'],
        ['More', '#/more'],
      ]);
      assert.deepEqual(await sectionsOf(page), ['workout', 'muscle-map', 'week-plan']);
      assert.equal(await currentTab(page), 'today');
      for (const [place, heading] of [
        ['training', 'Lifts'],
        ['body', 'Body'],
        ['more', 'More'],
        ['today', 'Today'],
      ] as const) {
        await page.click(`#tab-${place}`);
        await waitForScreen(page, place);
        assert.equal(await currentTab(page), place);
        assert.equal(await headingOf(page), heading);
        assert.equal(await focusedId(page), 'H1', "the new screen's heading takes focus");
      }
      assert.equal(await page.title(), 'Today · SwasthOS');
    });
  });

  it('Everything: five tabs, and Today with the slots, the workout and nutrients', async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, OWNER);
      assert.deepEqual(
        (await tabsOf(page)).map(([words]) => words),
        ['Today', 'Food', 'Training', 'Body', 'More'],
      );
      assert.deepEqual(await sectionsOf(page), ['slots', 'workout', 'nutrients']);
      await page.click('#tab-food');
      await waitForScreen(page, 'food');
      assert.equal(await headingOf(page), 'Food');
    });
  });

  it('Simple: no tab bar, her day in Hindi within the word limit, and the For family door to settings and back', async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, MAA);
      assert.deepEqual(await tabsOf(page), []);
      // Every piece of text Simple shows is a short label (PLAN §6): no line longer than the limit.
      const texts = await page.locator('main h1, main h2, main p, #family-door').allTextContents();
      for (const text of texts) assert.ok(text.trim().split(/\s+/u).length <= RULES.simpleLabelMaxWords, text);
      await page.click('#family-door');
      await waitForScreen(page, 'settings');
      assert.equal(await headingOf(page), 'सेटिंग्स');
      assert.equal(await page.locator('#family-door').isVisible(), false, 'the door is not shown on settings itself');
      await page.click('#settings-back');
      await waitForScreen(page, 'today');
      assert.equal(await page.locator('#family-door').isVisible(), true);
    });
  });

  it('sends an address the presentation does not reach home, and replaces it', async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, FRIEND, '#/food');
      await waitForScreen(page, 'today');
      assert.equal(new URL(page.url()).hash, '#/today', 'Gym has no Food: home, with the address replaced');
      await page.evaluate(() => {
        window.location.hash = '#/nowhere';
      });
      await page.waitForFunction(() => window.location.hash === '#/today');
      assert.equal(await screenOf(page), 'today');
    });
  });

  it('moves back and forward between screens with the browser', async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, OWNER);
      await page.click('#tab-training');
      await waitForScreen(page, 'training');
      await page.click('#tab-body');
      await waitForScreen(page, 'body');
      await page.goBack();
      await waitForScreen(page, 'training');
      assert.equal(await currentTab(page), 'training');
      await page.goForward();
      await waitForScreen(page, 'body');
      assert.equal(await currentTab(page), 'body');
    });
  });
});

// ── Settings ──────────────────────────────────────────────────────────────────────────────────

describe('settings', () => {
  it('shows a change at once, saves it, and the mirror follows; Undo puts it back', async () => {
    await journey(async (context) => {
      const { page, profile } = await openAs(context, OWNER, '#/settings');
      await waitForScreen(page, 'settings');
      await page.click('label[for="lang-hi"]');
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'सेटिंग्स');
      assert.equal((await rootOf(page)).lang, 'hi');
      assert.equal(await page.locator('nav.tabs a').first().textContent(), 'आज', 'the tab bar speaks Hindi too');
      const mirror = decodeStartupMirror(await readMirror(page));
      assert.ok(mirror.status === 'read' && mirror.mirror.lang === 'hi', 'the mirror follows');
      assert.equal(await page.locator('#undo').textContent(), 'वापस लें');
      await page.click('#undo');
      await page.waitForFunction(() => document.documentElement.lang === 'en');
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Settings');
      const harness = await openHarness(context);
      assert.equal((await storedSettings(harness, profile))['lang'], 'en', 'undone in the database');
    });
  });

  it('changes light or dark, and the text size within its bounds', async () => {
    await journey(async (context) => {
      const { page, profile } = await openAs(context, OWNER, '#/settings');
      await waitForScreen(page, 'settings');
      await page.click('label[for="theme-dark"]');
      assert.equal((await rootOf(page)).theme, 'dark', 'at once');
      assert.equal(await page.locator('#scale-smaller').isDisabled(), true, 'already the smallest');
      await page.click('#scale-larger');
      await page.waitForFunction((step) => document.documentElement.style.getPropertyValue('--scale') === String(1 + step), RULES.textScaleStep);
      await page.waitForFunction(() => document.querySelector('#scale-now')?.textContent.includes('113%') === true);
      const harness = await openHarness(context);
      const stored = await storedSettings(harness, profile);
      assert.deepEqual([stored['theme'], stored['scale']], ['dark', 1 + RULES.textScaleStep]);
    });
  });

  it('moves through a choice with the arrow keys, keeping focus on it', async () => {
    await journey(async (context) => {
      const { page } = await openAs(context, OWNER, '#/settings');
      await waitForScreen(page, 'settings');
      await page.focus('#theme-auto');
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => document.documentElement.dataset['theme'] === 'light');
      await page.waitForFunction(() => document.activeElement?.id === 'theme-light');
      assert.equal(await page.locator('#theme-light').isChecked(), true);
    });
  });

  it('moving to Simple gives its screens and size; the For family door leads back, and Undo restores', async () => {
    await journey(async (context) => {
      const { page, profile } = await openAs(context, OWNER, '#/settings');
      await waitForScreen(page, 'settings');
      await page.click('label[for="presentation-simple"]');
      await page.waitForFunction(() => document.documentElement.dataset['presentation'] === 'simple');
      assert.deepEqual(await tabsOf(page), [], 'no tab bar');
      assert.equal(Number((await rootOf(page)).scale), RULES.simpleScale);
      await page.click('#settings-back');
      await waitForScreen(page, 'today');
      assert.deepEqual(await sectionsOf(page), ['day-strip', 'day-cards']);
      await page.click('#undo');
      await page.waitForFunction(() => document.documentElement.dataset['presentation'] === 'everything');
      await waitForScreen(page, 'today');
      assert.equal((await tabsOf(page)).length, 5);
      const harness = await openHarness(context);
      const stored = await storedSettings(harness, profile);
      assert.deepEqual([stored['presentation'], stored['scale']], ['everything', 1], 'one undo put both back');
    });
  });
});

// ── Start-up says what it found ───────────────────────────────────────────────────────────────

describe('start-up says what it found', () => {
  it('names the features a browser lacks, and opens no storage', async () => {
    await journey(async (context) => {
      const page = await openApp(context, { without: ['indexedDB'] });
      assert.equal((await rootOf(page)).start, 'unsupported');
      assert.equal(await headingOf(page), 'This browser cannot run SwasthOS');
      assert.match((await page.locator('main').textContent()) ?? '', /It lacks IndexedDB\./u);
      const other = await openApp(context, { without: ['Intl.Segmenter', 'crypto.randomUUID'] });
      assert.match((await other.locator('main').textContent()) ?? '', /It lacks Web Crypto \(randomUUID\), Intl\.Segmenter\./u);
      assert.deepEqual(await databases(other), [], 'nothing was opened');
    });
  });

  it('names Temporal when the browser lacks it and its fallback cannot be fetched', async () => {
    const fallback = site.built.chunks.find((chunk) => chunk.inputs.includes('source/temporal-fallback.ts'));
    assert.ok(fallback !== undefined);
    await journey(
      async (context) => {
        await context.route(`**/${fallback.path}`, (route) => route.abort());
        const page = await openApp(context, { without: ['Temporal'] });
        assert.equal((await rootOf(page)).start, 'unsupported');
        assert.match((await page.locator('main').textContent()) ?? '', /It lacks Temporal\./u);
      },
      {},
      // The browser's own note of the fetch this journey blocks.
      [/Failed to load resource: net::ERR_FAILED/u],
    );
  });

  it('says plainly when the browser removed the data, and Start again leads to the first run', async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness, OWNER);
      await harness.evaluate(async (id) => window.harness.removeDatabase(id), profile);
      const page = await openApp(context);
      assert.equal((await rootOf(page)).start, 'cleared');
      assert.equal(await headingOf(page), 'The browser removed the data saved here');
      await page.click('#start-again');
      await waitForScreen(page, 'first-run-language');
    });
  });

  it('asks who is using the app when several people are here and none is chosen', async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      await makePerson(harness, OWNER);
      await makePerson(harness, FRIEND);
      await harness.evaluate(async () => window.harness.forgetActive());
      const page = await openApp(context);
      assert.equal((await rootOf(page)).start, 'choose');
      assert.deepEqual(await page.locator('main button').allTextContents(), ['Friend', 'Owner'], 'by name');
      await page.click('main button:has-text("Friend")');
      await page.waitForFunction(() => document.documentElement.dataset['start'] === 'ready');
      await waitForScreen(page, 'today');
      assert.equal((await rootOf(page)).presentation, 'gym');
    });
  });

  it("opens a newer version's data read-only: it says so, and settings cannot be changed", async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness, OWNER);
      await harness.evaluate(async (id) => window.harness.raiseLayout(id), profile);
      const page = await openApp(context, { hash: '#/settings' });
      await waitForScreen(page, 'settings');
      assert.match((await page.locator('[data-notice="notice.read-only"]').textContent()) ?? '', /Update the app/u);
      assert.equal(await page.locator('#theme-dark').isDisabled(), true);
      assert.equal(await page.locator('#scale-larger').isDisabled(), true);
    });
  });
});
