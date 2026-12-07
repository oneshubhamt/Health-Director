/**
 * The dependency-direction test (BUILD §1, rule 4): reads the import graph the compiler reports for
 * every project and fails on any import that points the wrong way. It also holds the pure layers
 * to rule 1 for what the `pure` compiler project cannot see: the clock and chance.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { PURE_LAYERS, findClockAndChance, findWrongArrows, layerOf } from '../tools/layers.ts';
import { NEW_PROJECTS, readProjectGraph, type Edge } from '../tools/projects.ts';
import { ROOT } from '../tools/repo.ts';

const graphs = NEW_PROJECTS.map((project) => readProjectGraph(project.config));
const edges: Edge[] = [
  ...new Map(graphs.flatMap((graph) => graph.edges).map((edge) => [`${edge.from}→${edge.to}`, edge])).values(),
];
const firstParty = [
  ...new Set(graphs.flatMap((graph) => graph.files).filter((file) => !file.includes('node_modules/'))),
];

function has(from: string, to: string): boolean {
  return edges.some((edge) => edge.from === from && edge.to === to);
}

describe('the direction of dependencies', () => {
  it('reads a real graph: the boot script reaches storage only through the data layer', () => {
    assert.ok(has('source/boot.ts', 'source/data/startup-mirror.ts'));
    assert.ok(has('source/data/startup-mirror.ts', 'source/domain/startup-mirror.ts'));
    assert.ok(has('source/domain/startup-mirror.ts', 'contracts/format-ledger.ts'));
    // A type-only import is an arrow too.
    assert.ok(has('contracts/data-architecture.ts', 'contracts/canonical-identities.ts'));
  });

  it('has every first-party file in a layer', () => {
    assert.ok(firstParty.length > 0);
    assert.deepEqual(
      firstParty.filter((file) => layerOf(file) === null),
      [],
    );
  });

  it('points every import the way the layers allow: ui → app → core → domain ← data', () => {
    assert.deepEqual(findWrongArrows(edges), []);
  });

  it('keeps the pure layers free of the clock and chance', () => {
    const pureFiles = firstParty.filter((file) => {
      const layer = layerOf(file);
      return layer !== null && PURE_LAYERS.includes(layer);
    });
    assert.ok(pureFiles.length > 0);
    const found = pureFiles.flatMap((file) =>
      findClockAndChance(fs.readFileSync(path.join(ROOT, file), 'utf8')).map((what) => `${file} ${what}`),
    );
    assert.deepEqual(found, []);
  });
});
