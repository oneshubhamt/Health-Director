/**
 * The executable contracts (BUILD §2) hold together, and the repository matches them.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { DATABASES, LOCAL_STORAGE_KEYS } from '../contracts/canonical-identities.ts';
import { DATA_ARCHITECTURE } from '../contracts/data-architecture.ts';
import { DEV_DEPENDENCIES, RUNTIME_DEPENDENCIES, TOOLCHAIN } from '../contracts/dependency-inventory.ts';
import { FORMAT_LEDGER, type FormatEntry, type FormatLedger } from '../contracts/format-ledger.ts';
import { PERFORMANCE_BUDGETS } from '../contracts/performance-budgets.ts';
import { LIMIT_NOTES, PRODUCTION_LIMITS } from '../contracts/production-limits.ts';
import { ROOT } from '../tools/repo.ts';

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/** Follows keys through nested objects; `undefined` where a key is missing. */
function at(value: unknown, ...keys: readonly string[]): unknown {
  let current = value;
  for (const key of keys) {
    if (!isRecord(current) || !Object.hasOwn(current, key)) return undefined;
    current = current[key];
  }
  return current;
}

const packageJson = readJson('package.json');
const lockfile = readJson('package-lock.json');
const expectedVersions = Object.fromEntries(
  Object.entries(DEV_DEPENDENCIES).map(([name, dependency]) => [name, dependency.version]),
);

describe('the dependency inventory', () => {
  it('matches package.json exactly: the same dev dependencies at the same exact versions', () => {
    assert.deepEqual(at(packageJson, 'devDependencies'), expectedVersions);
  });

  it('has no runtime dependencies, so nothing but our own code reaches the browser', () => {
    assert.deepEqual(RUNTIME_DEPENDENCIES, {});
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies']) {
      assert.equal(at(packageJson, field), undefined, `package.json has no ${field}`);
    }
  });

  it('pins Node and npm in .node-version, engines and packageManager', () => {
    assert.equal(fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim(), TOOLCHAIN.node);
    assert.deepEqual(at(packageJson, 'engines'), { node: TOOLCHAIN.node, npm: TOOLCHAIN.npm });
    assert.equal(at(packageJson, 'packageManager'), `npm@${TOOLCHAIN.npm}`);
  });

  it('matches the lockfile: each dependency locked at its version, under the licence recorded here', () => {
    assert.deepEqual(at(lockfile, 'packages', '', 'devDependencies'), expectedVersions);
    for (const [name, dependency] of Object.entries(DEV_DEPENDENCIES)) {
      const locked = at(lockfile, 'packages', `node_modules/${name}`);
      assert.equal(at(locked, 'version'), dependency.version, `${name} version`);
      assert.equal(at(locked, 'license'), dependency.licence, `${name} licence`);
      assert.equal(at(locked, 'dev'), true, `${name} is a development dependency`);
    }
  });

  it('gives every dependency its reason', () => {
    for (const [name, dependency] of Object.entries(DEV_DEPENDENCIES)) {
      assert.ok(dependency.why.trim().length > 0, name);
    }
  });
});

describe('the data architecture and the canonical identities', () => {
  const families = Object.values(DATA_ARCHITECTURE);

  it('gives every store and every localStorage key exactly one family', () => {
    for (const [database, identity] of Object.entries(DATABASES)) {
      for (const store of identity.stores) {
        const owners = families.filter(
          (family) => family.home.in === 'indexeddb' && family.home.database === database && family.home.store === store,
        );
        assert.equal(owners.length, 1, `${database}/${store}`);
      }
    }
    for (const key of Object.keys(LOCAL_STORAGE_KEYS)) {
      const owners = families.filter((family) => family.home.in === 'localStorage' && family.home.key === key);
      assert.equal(owners.length, 1, key);
    }
  });

  it('stores only what is not worked out: derived data lives nowhere, and everything else somewhere', () => {
    for (const [name, family] of Object.entries(DATA_ARCHITECTURE)) {
      assert.equal(family.class === 'derived', family.home.in === 'nowhere', name);
    }
  });

  it('keeps every name unique', () => {
    const names = [
      ...Object.values(DATABASES).map((database) => database.name),
      ...Object.values(LOCAL_STORAGE_KEYS),
    ];
    assert.equal(new Set(names).size, names.length);
  });
});

describe('the format ledger', () => {
  const ledger: FormatLedger = FORMAT_LEDGER;
  const entries: readonly (readonly [string, FormatEntry])[] = [
    ['startupMirror', ledger.startupMirror],
    ...Object.entries(ledger.layouts),
    ...Object.entries(ledger.kinds),
  ];

  it('reads what it writes, in whole positive formats, each listed once', () => {
    for (const [name, entry] of entries) {
      assert.ok(entry.readable.includes(entry.current), `${name} reads its current format`);
      assert.ok(entry.readable.every((v) => Number.isInteger(v) && v > 0), `${name} formats are whole and positive`);
      assert.equal(new Set(entry.readable).size, entry.readable.length, `${name} formats are listed once`);
      assert.ok(entry.readable.every((v) => v <= entry.current), `${name} reads nothing newer than it writes`);
    }
  });
});

describe('limits and budgets', () => {
  it('gives every production limit a positive whole value and a reason', () => {
    assert.deepEqual(Object.keys(LIMIT_NOTES).sort(), Object.keys(PRODUCTION_LIMITS).sort());
    for (const [id, value] of Object.entries(PRODUCTION_LIMITS)) assert.ok(Number.isInteger(value) && value > 0, id);
    for (const [id, note] of Object.entries(LIMIT_NOTES)) assert.ok(note.reason.trim().length > 0, id);
  });

  it('gives every performance budget a positive limit, what it measures, a reason and a source', () => {
    for (const [id, budget] of Object.entries(PERFORMANCE_BUDGETS)) {
      assert.ok(budget.limit > 0, id);
      for (const text of [budget.measures, budget.reason, budget.source]) assert.ok(text.trim().length > 0, id);
    }
  });
});
