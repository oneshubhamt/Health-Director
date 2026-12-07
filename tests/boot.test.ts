/**
 * The early boot script as it ships (BUILD §2): the very bytes the build inlines into the page, run in
 * a sandbox that holds only a stand-in for localStorage and for the page's root element. Study
 * Director tests its early script the same way. The sandbox has nothing else, so the script is also
 * shown to touch nothing but the mirror and the root element.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { LOCAL_STORAGE_KEYS } from '../contracts/canonical-identities.ts';
import { RULES } from '../source/core/rules.ts';
import { buildBoot } from '../tools/build-app.ts';

const boot = await buildBoot();

const PROFILE = 'prof_maa_miw2k7c0_3f9c2b1e';

/** The parts of `<html>` the boot script may touch, as the shell leaves them. */
class FakeRoot {
  lang = 'en';
  readonly dataset: Record<string, string> = { theme: 'auto' };
  readonly properties = new Map<string, string>();
  readonly style = {
    setProperty: (name: string, value: string): void => {
      this.properties.set(name, value);
    },
  };

  removeAttribute(name: string): void {
    const key = name.replace(/^data-/u, '').replace(/-([a-z])/gu, (_match, letter: string) => letter.toUpperCase());
    Reflect.deleteProperty(this.dataset, key);
  }
}

interface Run {
  readonly root: FakeRoot;
  readonly asked: readonly string[];
}

/** Runs the boot script with `getItem` standing in for localStorage's. */
function runBoot(getItem: (key: string) => string | null): Run {
  const root = new FakeRoot();
  const asked: string[] = [];
  runInNewContext(boot, {
    localStorage: {
      getItem: (key: string): string | null => {
        asked.push(key);
        return getItem(key);
      },
    },
    document: { documentElement: root },
  });
  return { root, asked };
}

function stored(mirror: unknown): (key: string) => string | null {
  return () => JSON.stringify(mirror);
}

const MIRROR = { v: 1, theme: 'dark', lang: 'hi', scale: 1.375, presentation: 'simple', profile: PROFILE };

/** What the root carries when the mirror cannot be used: the first-run defaults, and why. */
function assertDefaults(root: FakeRoot, mirror: string): void {
  assert.equal(root.lang, 'en');
  assert.deepEqual({ ...root.dataset }, { theme: 'auto', mirror });
  assert.equal(root.properties.get('--scale'), String(RULES.textScaleMin));
}

describe('the early boot script, as shipped', () => {
  it('asks for the startup mirror once, by its canonical key, and nothing else', () => {
    const { asked } = runBoot(() => null);
    assert.deepEqual(asked, [LOCAL_STORAGE_KEYS.startupMirror]);
  });

  it('puts a usable mirror onto the page before anything else runs', () => {
    const { root } = runBoot(stored(MIRROR));
    assert.equal(root.lang, 'hi');
    assert.deepEqual(
      { ...root.dataset },
      { theme: 'dark', mirror: 'read', presentation: 'simple', profileScope: PROFILE },
    );
    assert.equal(root.properties.get('--scale'), '1.375');
  });

  it('keeps the text size within its bounds', () => {
    assert.equal(runBoot(stored({ ...MIRROR, scale: 5 })).root.properties.get('--scale'), String(RULES.textScaleMax));
    assert.equal(runBoot(stored({ ...MIRROR, scale: 0.5 })).root.properties.get('--scale'), String(RULES.textScaleMin));
  });

  it('starts from the first-run defaults when nothing is stored', () => {
    assertDefaults(runBoot(() => null).root, 'absent');
  });

  it("holds a newer version's mirror unused, and guesses no profile from it", () => {
    assertDefaults(runBoot(stored({ v: 2, theme: 'dark', profile: PROFILE })).root, 'newer');
  });

  it('ignores a damaged mirror whole: broken text, a wrong field, or a loose profile id', () => {
    for (const raw of [
      '{"v":1,"theme":',
      JSON.stringify({ ...MIRROR, theme: 'sepia' }),
      JSON.stringify({ ...MIRROR, profile: 'prof_maa_1765100000000_k3x9' }),
      JSON.stringify({ ...MIRROR, extra: true }),
    ]) {
      assertDefaults(runBoot(() => raw).root, 'unreadable');
    }
  });

  it('carries on when storage cannot be read at all', () => {
    const { root } = runBoot(() => {
      throw new Error('SecurityError: storage is blocked');
    });
    assertDefaults(root, 'unavailable');
  });

  it('carries on when localStorage itself cannot be reached', () => {
    const root = new FakeRoot();
    const sandbox = {
      get localStorage(): never {
        throw new Error('SecurityError: storage is blocked');
      },
      document: { documentElement: root },
    };
    runInNewContext(boot, sandbox);
    assertDefaults(root, 'unavailable');
  });
});
