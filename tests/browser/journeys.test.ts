/**
 * Journeys in a real browser (BUILD §3; STATUS, package 1.2): the app built as it ships, and the real
 * data layer, in Chromium, with its own IndexedDB, Web Locks and BroadcastChannel.
 *
 * - A write is whole or not at all.
 * - Newer-format data is left untouched.
 * - The mirror is never read as the truth.
 * - Undo restores.
 * - Two tabs share one person's data without losing a save.
 * - Where Temporal is missing, the fallback is fetched, and only there.
 *
 * Each journey has a browser context of its own, so starts with empty storage. Any error in a page fails it.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { build } from 'esbuild';
import { chromium, type BrowserContext, type Page } from 'playwright';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { isProfileId, makeProfileId, type ProfileId } from '../../source/domain/profile-id.ts';
import { decodeStartupMirror, encodeStartupMirror, STARTUP_MIRROR_FORMAT } from '../../source/domain/startup-mirror.ts';
import { decodeStorageHealth } from '../../source/domain/storage-health.ts';
import { buildApp } from '../../tools/build-app.ts';
import { ROOT, makeScratchDir, relativeTo } from '../../tools/repo.ts';
import type { NewPerson, Notes, Outcome, Step } from './harness.ts';

// ── The site: the app as it ships, and the harness beside it, from one origin ─────────────────

const scratch = makeScratchDir('journeys');
const site = path.join(scratch, 'site');
const built = await buildApp({ outDir: relativeTo(ROOT, site) });
await build({
  absWorkingDir: ROOT,
  entryPoints: ['tests/browser/harness.ts'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  outfile: path.join(site, 'harness.js'),
  logLevel: 'silent',
});
fs.writeFileSync(
  path.join(site, 'harness.html'),
  '<!doctype html>\n<html lang="en">\n<meta charset="utf-8" />\n<title>Journeys</title>\n<script type="module" src="harness.js"></script>\n</html>\n',
  'utf8',
);

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

/** Serves the site on 127.0.0.1, which the browser treats as secure, as it does the real host. */
const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (pathname === '/favicon.ico') {
    response.writeHead(204).end();
    return;
  }
  const file = path.join(site, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
  const type = TYPES[path.extname(file)];
  if (!file.startsWith(`${site}${path.sep}`) || type === undefined || !fs.existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});
await new Promise<void>((resolve) => {
  server.listen(0, '127.0.0.1', resolve);
});
const address = server.address();
assert.ok(address !== null && typeof address === 'object');
const origin = `http://127.0.0.1:${String(address.port)}`;

const browser = await chromium.launch();

after(async () => {
  await browser.close();
  await new Promise((resolve) => {
    server.close(resolve);
  });
  fs.rmSync(scratch, { recursive: true, force: true });
});

// ── Journeys and pages ────────────────────────────────────────────────────────────────────────

/** Runs a journey in a fresh context (empty storage); an error in any of its pages fails it. */
async function journey(work: (context: BrowserContext) => Promise<void>): Promise<void> {
  const context = await browser.newContext();
  const problems: string[] = [];
  context.on('page', (page) => {
    page.on('pageerror', (error) => {
      problems.push(`${page.url()}: ${error.message}`);
    });
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`${page.url()}: ${message.text()}`);
    });
  });
  try {
    await work(context);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
}

async function openHarness(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${origin}/harness.html`);
  await page.waitForFunction(() => 'harness' in window);
  return page;
}

interface AppOptions {
  /** Text put in the startup mirror before the page's own scripts run. */
  readonly mirror?: string;
  /** Takes Temporal away before the page's own scripts run, as on a browser that lacks it. */
  readonly withoutTemporal?: boolean;
}

/** Opens the app and waits until start-up has said what it found; fails at once if the page throws first. */
async function openApp(context: BrowserContext, options: AppOptions = {}): Promise<Page> {
  const page = await context.newPage();
  if (options.mirror !== undefined) {
    await page.addInitScript(([key, value]) => {
      localStorage.setItem(key, value);
    }, [LOCAL_STORAGE_KEYS.startupMirror, options.mirror] as const);
  }
  if (options.withoutTemporal === true) {
    await page.addInitScript(() => {
      Reflect.deleteProperty(globalThis, 'Temporal');
    });
  }
  // Settles with the error's message, or with null once the page closes: never left to reject unheard.
  const threw = page.waitForEvent('pageerror', { timeout: 0 }).then(
    (error) => error.message,
    () => null,
  );
  await page.goto(`${origin}/`);
  const started = page.waitForFunction(() => document.documentElement.dataset['start'] !== undefined).then(() => null);
  const problem = await Promise.race([started, threw]);
  if (problem !== null) assert.fail(`The page threw while starting: ${problem}`);
  return page;
}

interface Root {
  readonly start: string | null;
  readonly mirror: string | null;
  readonly lang: string;
  readonly theme: string | null;
  readonly presentation: string | null;
  readonly profile: string | null;
  readonly scale: string;
}

/** What the page's root element says. */
async function rootOf(page: Page): Promise<Root> {
  return page.evaluate(() => {
    const root = document.documentElement;
    return {
      start: root.dataset['start'] ?? null,
      mirror: root.dataset['mirror'] ?? null,
      lang: root.lang,
      theme: root.dataset['theme'] ?? null,
      presentation: root.dataset['presentation'] ?? null,
      profile: root.dataset['profileScope'] ?? null,
      scale: root.style.getPropertyValue('--scale'),
    };
  });
}

async function readMirror(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), LOCAL_STORAGE_KEYS.startupMirror);
}

async function writeMirror(page: Page, text: string): Promise<void> {
  await page.evaluate(([key, value]) => {
    localStorage.setItem(key, value);
  }, [LOCAL_STORAGE_KEYS.startupMirror, text] as const);
}

async function readHealth(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), LOCAL_STORAGE_KEYS.storageHealth);
}

const MAA: NewPerson = { name: 'Maa', lang: 'hi', presentation: 'simple', theme: 'dark', scale: 1.375 };
const EVERY_STORE = ['records', 'facts', 'settings', 'meta'] as const;

async function makePerson(page: Page, person: NewPerson = MAA): Promise<ProfileId> {
  const id = await page.evaluate(async (input) => window.harness.makePerson(input), person);
  assert.ok(isProfileId(id), id);
  return id;
}

async function run(page: Page, profile: string, steps: readonly Step[]): Promise<Outcome> {
  return page.evaluate(async (input) => window.harness.run(input.profile, input.steps), { profile, steps });
}

async function notes(page: Page, profile: string): Promise<Notes> {
  return page.evaluate(async (id) => window.harness.notes(id), profile);
}

async function counter(page: Page, profile: string): Promise<number> {
  return page.evaluate(async (id) => window.harness.counter(id), profile);
}

async function snapshot(page: Page, profile: string, stores: readonly string[] = EVERY_STORE): Promise<string> {
  return page.evaluate(async (input) => window.harness.snapshot(input.profile, input.stores), { profile, stores });
}

function texts(listed: Notes): string[] {
  return listed.entries.map((entry) => entry.text).sort((a, b) => a.localeCompare(b));
}

/** A profile id no database holds, for a mirror to lie with. */
const STRANGER = makeProfileId('Stranger', Temporal.Instant.from('2026-12-07T05:30:00Z'), 'deadbeef');

const LYING_MIRROR = encodeStartupMirror({ v: STARTUP_MIRROR_FORMAT, theme: 'light', lang: 'en', scale: 2, presentation: 'gym', profile: STRANGER });

// ── A write is whole or not at all ────────────────────────────────────────────────────────────

describe('a write in the browser', () => {
  it('commits every change of a command together, and counts the batch once', async () => {
    await journey(async (context) => {
      const page = await openHarness(context);
      const profile = await makePerson(page);
      const first = await counter(page, profile);
      const outcome = await run(page, profile, [
        { op: 'add', text: 'one' },
        { op: 'add', text: 'two' },
        { op: 'theme', theme: 'light' },
      ]);
      assert.deepEqual(outcome, { status: 'written', changes: 3, counter: first + 1 });
      assert.deepEqual(texts(await notes(page, profile)), ['one', 'two']);
      assert.equal(await counter(page, profile), first + 1);
    });
  });

  it('leaves nothing written when a command fails part-way, however it fails', async () => {
    await journey(async (context) => {
      const page = await openHarness(context);
      const profile = await makePerson(page);
      await run(page, profile, [{ op: 'add', text: 'already there' }]);
      const before = await snapshot(page, profile);
      const health = await readHealth(page);
      const failures: readonly (readonly [readonly Step[], Outcome])[] = [
        [[{ op: 'add', text: 'one' }, { op: 'theme', theme: 'light' }, { op: 'throw' }], { status: 'failed', name: 'Error' }],
        [[{ op: 'add', text: 'one' }, { op: 'add', text: '' }], { status: 'refused', reason: 'invalid' }],
        // The browser commits a transaction left idle, so by the end of the wait it has finished (with
        // nothing in it), and the gathered writes cannot join it: IndexedDB refuses the finished transaction.
        [[{ op: 'add', text: 'one' }, { op: 'wait' }, { op: 'add', text: 'two' }], { status: 'failed', name: 'InvalidStateError' }],
      ];
      for (const [steps, expected] of failures) {
        assert.deepEqual(await run(page, profile, steps), expected);
        assert.equal(await snapshot(page, profile), before, `${JSON.stringify(steps)} left nothing`);
        assert.equal(await readHealth(page), health, 'no good write is noted');
      }
      assert.deepEqual(texts(await notes(page, profile)), ['already there']);
    });
  });

  it('never overwrites newer work from another tab: a stale copy is refused and changes nothing', async () => {
    await journey(async (context) => {
      const one = await openHarness(context);
      const profile = await makePerson(one);
      await run(one, profile, [{ op: 'add', text: 'first' }]);
      const [note] = (await notes(one, profile)).entries;
      assert.ok(note !== undefined);
      const seen = await one.evaluate(async (input) => window.harness.seen(input.profile, input.id), { profile, id: note.id });

      const two = await openHarness(context);
      assert.equal((await run(two, profile, [{ op: 'replace', seen, text: 'edited in the other tab' }])).status, 'written');
      const before = await snapshot(one, profile);
      assert.deepEqual(await run(one, profile, [{ op: 'replace', seen, text: 'from an old copy' }]), { status: 'refused', reason: 'stale' });
      assert.equal(await snapshot(one, profile), before);
      assert.deepEqual(texts(await notes(one, profile)), ['edited in the other tab']);
    });
  });
});

// ── Two tabs ──────────────────────────────────────────────────────────────────────────────────

describe('two tabs', () => {
  it('take turns: every save from both lands, each batch counted once', async () => {
    await journey(async (context) => {
      const one = await openHarness(context);
      const profile = await makePerson(one);
      const two = await openHarness(context);
      const start = await counter(one, profile);
      const each = 12;
      const outcomes = (
        await Promise.all([
          one.evaluate(async (input) => window.harness.addMany(input.profile, 'one', input.each), { profile, each }),
          two.evaluate(async (input) => window.harness.addMany(input.profile, 'two', input.each), { profile, each }),
        ])
      ).flat();
      const counters = outcomes.map((outcome) => (outcome.status === 'written' ? outcome.counter : null));
      const expected = Array.from({ length: 2 * each }, (_unused, at) => start + 1 + at);
      assert.deepEqual(
        [...counters].sort((a, b) => (a ?? 0) - (b ?? 0)),
        expected,
        'each save has a counter of its own, none lost and none repeated',
      );
      assert.equal((await notes(two, profile)).entries.length, 2 * each);
      assert.equal(await counter(two, profile), start + 2 * each);
      const health = decodeStorageHealth(await readHealth(two));
      assert.ok(health.status === 'read');
      assert.equal(health.value.profiles[profile]?.counter, start + 2 * each, 'the last good write noted is the last one made');
    });
  });

  it("follow each other: the app shows a setting changed in another tab, and the mirror follows", async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness, { ...MAA, theme: 'light' });
      const app = await openApp(context);
      assert.equal((await rootOf(app)).theme, 'light');
      assert.equal((await run(harness, profile, [{ op: 'theme', theme: 'dark' }])).status, 'written');
      await app.waitForFunction(() => document.documentElement.dataset['theme'] === 'dark');
      const mirror = decodeStartupMirror(await readMirror(app));
      assert.ok(mirror.status === 'read');
      assert.equal(mirror.mirror.theme, 'dark');
    });
  });
});

// ── Newer-format data is left untouched ───────────────────────────────────────────────────────

describe('newer-format data', () => {
  it('a note in a newer format is held: not listed, refused when read, and kept exactly as it was', async () => {
    await journey(async (context) => {
      const page = await openHarness(context);
      const profile = await makePerson(page);
      const id = '6f1d7a52-3c84-4b9e-a0d2-8e5f4c3b2a19';
      const newer = { id, kind: 'test-note', v: 2, at: '2027-03-01T05:30:00.000Z', rev: {}, text: 'from a newer version', colour: 'teal' };
      await page.evaluate(async (input) => window.harness.putRaw(input.profile, 'records', [input.newer]), { profile, newer });

      assert.deepEqual(await notes(page, profile), { entries: [], held: 1 });
      assert.deepEqual(await run(page, profile, [{ op: 'get', id }]), { status: 'refused', reason: 'held' });
      assert.equal((await run(page, profile, [{ op: 'add', text: 'beside it' }])).status, 'written');
      const records: unknown = JSON.parse(await snapshot(page, profile, ['records']));
      assert.ok(JSON.stringify(records).includes(JSON.stringify(newer)), 'the held note is stored exactly as it was');
    });
  });

  it('a database a newer version laid out is opened read-only, and nothing is written to it', async () => {
    await journey(async (context) => {
      const page = await openHarness(context);
      const profile = await makePerson(page);
      const layout = await page.evaluate(async (id) => window.harness.raiseLayout(id), profile);
      assert.equal(layout, 2);
      const before = await snapshot(page, profile);
      const tried = await page.evaluate(async (input) => window.harness.runFresh(input.profile, input.steps), {
        profile,
        steps: [{ op: 'add', text: 'not here' }] satisfies Step[],
      });
      assert.deepEqual(tried, { opening: 'read-only', outcome: { status: 'refused', reason: 'read-only' } });
      assert.equal(await snapshot(page, profile), before);
    });
  });

  it('the app starts on settings in a newer format without guessing, and leaves them and the mirror alone', async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness);
      const newer = { id: 'theme', kind: 'setting', v: 2, at: '2027-03-01T05:30:00.000Z', rev: {}, value: { colour: 'sepia' } };
      await harness.evaluate(async (input) => window.harness.putRaw(input.profile, 'settings', [input.newer]), { profile, newer });
      const settings = await snapshot(harness, profile, ['settings']);
      const mirror = await readMirror(harness);

      const app = await openApp(context);
      const root = await rootOf(app);
      assert.equal(root.start, 'ready');
      assert.equal(root.profile, profile, "the device's database names the person");
      assert.equal(await snapshot(harness, profile, ['settings']), settings);
      assert.equal(await readMirror(app), mirror, 'no mirror is written from a guess');
    });
  });

  it("a newer version's mirror is left as it is, while the page shows the truth", async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness);
      const newer = '{"v":2,"theme":"light","lang":"en","scale":2,"presentation":"gym","layout":"columns"}';
      await writeMirror(harness, newer);
      const app = await openApp(context);
      const root = await rootOf(app);
      assert.deepEqual([root.start, root.mirror, root.theme, root.lang, root.profile], ['ready', 'newer', 'dark', 'hi', profile]);
      assert.equal(await readMirror(app), newer);
    });
  });
});

// ── The mirror is never read as the truth ─────────────────────────────────────────────────────

describe('the startup mirror', () => {
  it('is overruled when it lies about the look and the person: the page shows the databases, and the mirror is rewritten', async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness);
      await writeMirror(harness, LYING_MIRROR);
      const app = await openApp(context);
      assert.deepEqual(await rootOf(app), {
        start: 'ready',
        mirror: 'read',
        lang: 'hi',
        theme: 'dark',
        presentation: 'simple',
        profile,
        scale: '1.375',
      });
      const mirror = decodeStartupMirror(await readMirror(app));
      assert.ok(mirror.status === 'read');
      assert.deepEqual(mirror.mirror, { v: STARTUP_MIRROR_FORMAT, theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', profile });
    });
  });

  it('is not a first run when unreadable: the person is found in the databases, and the mirror repaired', async () => {
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness);
      await writeMirror(harness, '{"v":1,"theme":');
      const app = await openApp(context);
      const root = await rootOf(app);
      assert.deepEqual([root.start, root.mirror, root.theme, root.profile], ['ready', 'unreadable', 'dark', profile]);
      assert.equal(decodeStartupMirror(await readMirror(app)).status, 'read');
    });
  });

  it('is not a person: with no databases the app starts the first run, and names nobody', async () => {
    await journey(async (context) => {
      const app = await openApp(context, { mirror: LYING_MIRROR });
      const root = await rootOf(app);
      assert.equal(root.start, 'first-run');
      assert.equal(root.mirror, 'read', 'the boot script read it, for the first paint only');
      assert.equal(root.profile, null, 'no profile is taken from the mirror');
    });
  });
});

// ── Undo restores ─────────────────────────────────────────────────────────────────────────────

describe('undo', () => {
  it('restores: adding notes and changing a setting, then undoing, leaves the content as it was', async () => {
    await journey(async (context) => {
      const page = await openHarness(context);
      const profile = await makePerson(page);
      await run(page, profile, [{ op: 'add', text: 'kept' }]);
      const notesBefore = await notes(page, profile);
      const settingsBefore = await page.evaluate(async (id) => window.harness.settings(id), profile);
      const outcome = await run(page, profile, [
        { op: 'add', text: 'one' },
        { op: 'add', text: 'two' },
        { op: 'theme', theme: 'light' },
      ]);
      assert.equal(outcome.status, 'written');
      assert.equal((await page.evaluate(async (id) => window.harness.undo(id), profile)).status, 'written');
      assert.deepEqual(await notes(page, profile), notesBefore);
      assert.deepEqual(await page.evaluate(async (id) => window.harness.settings(id), profile), settingsBefore);
      const mirror = decodeStartupMirror(await readMirror(page));
      assert.ok(mirror.status === 'read');
      assert.equal(mirror.mirror.theme, 'dark', 'the mirror follows the undo');
    });
  });
});

// ── The Temporal fallback ─────────────────────────────────────────────────────────────────────

const fallback = built.chunks.find((chunk) => chunk.inputs.some((input) => input.startsWith('node_modules/temporal-polyfill/')));

describe('Temporal', () => {
  it('is native in Chromium: the fallback is never fetched', async () => {
    assert.ok(fallback !== undefined);
    await journey(async (context) => {
      const fetched: string[] = [];
      context.on('request', (request) => {
        fetched.push(new URL(request.url()).pathname);
      });
      const app = await openApp(context);
      assert.equal((await rootOf(app)).start, 'first-run');
      assert.ok(fetched.includes(`/${built.entry}`), fetched.join(', '));
      assert.ok(!fetched.includes(`/${fallback.path}`), fetched.join(', '));
    });
  });

  it('is filled in where the browser lacks it: the fallback is fetched first, and the app runs on it', async () => {
    assert.ok(fallback !== undefined);
    await journey(async (context) => {
      const harness = await openHarness(context);
      const profile = await makePerson(harness);
      const fetched: string[] = [];
      context.on('request', (request) => {
        fetched.push(new URL(request.url()).pathname);
      });
      const app = await openApp(context, { withoutTemporal: true });
      assert.ok(fetched.includes(`/${fallback.path}`), fetched.join(', '));
      const root = await rootOf(app);
      assert.deepEqual([root.start, root.theme, root.profile], ['ready', 'dark', profile]);
      assert.equal(await app.evaluate(() => typeof Temporal.Now.instant().epochMilliseconds), 'number');
    });
  });
});
