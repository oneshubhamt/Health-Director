import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAY_IMPORT, findClockAndChance, findWrongArrows, layerOf, type Layer } from './layers.ts';

/** The layers of the app itself, as opposed to tooling and packages. */
const APP_LAYERS = ['contracts', 'domain', 'content', 'core', 'data', 'app', 'ui', 'worker', 'entry'] as const satisfies readonly Layer[];
type AppLayer = (typeof APP_LAYERS)[number];

/** A file in each app layer. */
const FILES: Readonly<Record<AppLayer, string>> = {
  contracts: 'contracts/format-ledger.ts',
  domain: 'source/domain/startup-mirror.ts',
  content: 'content/foods.ts',
  core: 'source/core/rules.ts',
  data: 'source/data/startup-mirror.ts',
  app: 'source/app/today.ts',
  ui: 'source/ui/shell.ts',
  worker: 'source/worker/service-worker.ts',
  entry: 'source/main.ts',
};

function arrow(from: string, to: string): { from: string; to: string; specifier: string } {
  return { from, to, specifier: to };
}

describe('layers', () => {
  it('puts each file in its layer', () => {
    for (const [layer, file] of Object.entries(FILES)) assert.equal(layerOf(file), layer, file);
    assert.equal(layerOf('source/boot.ts'), 'entry');
    assert.equal(layerOf('source/core/rules.test.ts'), 'tooling');
    assert.equal(layerOf('tools/layers.ts'), 'tooling');
    assert.equal(layerOf('build/check.mts'), 'tooling');
    assert.equal(layerOf('node_modules/esbuild/lib/main.d.ts'), 'package');
    assert.equal(layerOf('../../node_modules/esbuild/lib/main.d.ts'), 'package');
    assert.equal(layerOf('legacy/source/main.ts'), null);
    assert.equal(layerOf('source/stray.ts'), null);
  });

  it('allows the arrows of BUILD §1: ui → app → core → domain ← data, entry wires data', () => {
    const allowed: readonly (readonly [AppLayer, AppLayer])[] = [
      ['ui', 'app'],
      ['app', 'core'],
      ['core', 'domain'],
      ['data', 'domain'],
      ['entry', 'data'],
      ['entry', 'ui'],
      ['content', 'domain'],
      ['worker', 'core'],
      ['domain', 'contracts'],
      ['ui', 'contracts'],
    ];
    const edges = allowed.map(([from, to]) => arrow(FILES[from], FILES[to]));
    assert.deepEqual(findWrongArrows(edges), []);
  });

  it('refuses every arrow that points back up, or around the composition root', () => {
    const wrong: readonly (readonly [AppLayer, AppLayer])[] = [
      ['core', 'ui'],
      ['core', 'app'],
      ['domain', 'core'],
      ['data', 'core'],
      ['data', 'app'],
      ['app', 'ui'],
      ['app', 'data'],
      ['ui', 'data'],
      ['contracts', 'domain'],
      ['domain', 'content'],
      ['worker', 'ui'],
      ['ui', 'entry'],
    ];
    for (const [from, to] of wrong) {
      const edges = [arrow(FILES[from], FILES[to])];
      assert.equal(findWrongArrows(edges).length, 1, `${from} → ${to}`);
    }
  });

  it('keeps app code away from packages, tooling and the legacy app; tooling may import anything', () => {
    const stray = [
      arrow(FILES.ui, 'node_modules/esbuild/lib/main.d.ts'),
      arrow(FILES.core, 'tools/layers.ts'),
      arrow(FILES.app, 'legacy/source/core/format.ts'),
      arrow('source/stray.ts', FILES.domain),
    ];
    assert.equal(findWrongArrows(stray).length, stray.length);
    const tooling = Object.values(FILES).map((file) => arrow('tests/probes.test.ts', file));
    assert.deepEqual(findWrongArrows(tooling), []);
  });

  it('points one way: no app layer can reach itself again through what it may import', () => {
    for (const start of APP_LAYERS) {
      const seen = new Set<Layer>();
      const queue: Layer[] = MAY_IMPORT[start].filter((layer) => layer !== start);
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        assert.notEqual(next, start, `${start} reaches itself`);
        if (seen.has(next)) continue;
        seen.add(next);
        queue.push(...MAY_IMPORT[next].filter((layer) => layer !== next));
      }
    }
  });
});

describe('the clock and chance', () => {
  it('finds reading the clock and using chance', () => {
    for (const text of ['Date.now()', 'const d = new Date();', 'String(Date())', 'Math.random() < 0.5', 'Date.now ()']) {
      assert.ok(findClockAndChance(text).length > 0, text);
    }
  });

  it('allows a date that is passed in or built from given parts', () => {
    for (const text of [
      'new Date(day)',
      'new Date(2026, 0, 1)',
      'Date.UTC(2026, 0, 1)',
      'date()',
      'toDate()',
      'updateDate()',
      'x.Date()',
      'random()',
    ]) {
      assert.deepEqual(findClockAndChance(text), [], text);
    }
  });
});
