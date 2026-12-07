/**
 * The executable contracts (BUILD §2) hold together, and the repository matches them.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CHANNELS, DATABASES, INDEXES, LOCAL_STORAGE_KEYS, LOCKS, STORE_LAYOUTS, STORES } from '../contracts/canonical-identities.ts';
import { DATA_ARCHITECTURE } from '../contracts/data-architecture.ts';
import {
  DEV_DEPENDENCIES,
  PLATFORM_BINARIES,
  RUNTIME_DEPENDENCIES,
  TOOLCHAIN,
  TRANSITIVE_DEPENDENCIES,
} from '../contracts/dependency-inventory.ts';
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
const expectedRuntimeVersions = Object.fromEntries(
  Object.entries(RUNTIME_DEPENDENCIES).map(([name, dependency]) => [name, dependency.version]),
);
const DIRECT = { ...DEV_DEPENDENCIES, ...RUNTIME_DEPENDENCIES };

/** Whether a package is there for development only: a dev dependency, or brought by one. */
function isDevelopmentOnly(name: string): boolean {
  if (Object.hasOwn(DEV_DEPENDENCIES, name)) return true;
  if (Object.hasOwn(RUNTIME_DEPENDENCIES, name)) return false;
  const brought = Object.entries(TRANSITIVE_DEPENDENCIES).find(([transitive]) => transitive === name);
  if (brought !== undefined) return Object.hasOwn(DEV_DEPENDENCIES, brought[1].from);
  return true;
}

/** Every package the lockfile installs, by name. */
const lockedField = at(lockfile, 'packages');
const lockedPackages = new Map(
  Object.entries(isRecord(lockedField) ? lockedField : {})
    .filter(([key]) => key.startsWith('node_modules/'))
    .map(([key, value]) => [key.slice('node_modules/'.length), value]),
);

describe('the dependency inventory', () => {
  it('matches package.json exactly: the same dev dependencies at the same exact versions', () => {
    assert.deepEqual(at(packageJson, 'devDependencies'), expectedVersions);
  });

  it('matches package.json exactly: the runtime dependencies, each a fallback imported by one named file', () => {
    assert.deepEqual(at(packageJson, 'dependencies'), expectedRuntimeVersions);
    for (const field of ['optionalDependencies', 'peerDependencies', 'bundleDependencies']) {
      assert.equal(at(packageJson, field), undefined, `package.json has no ${field}`);
    }
    for (const [name, dependency] of Object.entries(RUNTIME_DEPENDENCIES)) {
      assert.equal(dependency.ships, 'fallback', name);
      assert.ok(fs.existsSync(path.join(ROOT, dependency.importedBy)), `${name} is imported by ${dependency.importedBy}`);
    }
  });

  it('pins Node and npm in .node-version, engines, devEngines and packageManager', () => {
    assert.equal(fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim(), TOOLCHAIN.node);
    assert.deepEqual(at(packageJson, 'engines'), { node: TOOLCHAIN.node, npm: TOOLCHAIN.npm });
    assert.deepEqual(at(packageJson, 'devEngines'), {
      runtime: { name: 'node', version: TOOLCHAIN.node, onFail: 'error' },
      packageManager: { name: 'npm', version: TOOLCHAIN.npm, onFail: 'error' },
    });
    assert.equal(at(packageJson, 'packageManager'), `npm@${TOOLCHAIN.npm}`);
  });

  it('matches the lockfile: each dependency locked at its version, under the licence recorded here', () => {
    assert.deepEqual(at(lockfile, 'packages', '', 'devDependencies'), expectedVersions);
    assert.deepEqual(at(lockfile, 'packages', '', 'dependencies'), expectedRuntimeVersions);
    for (const [name, dependency] of Object.entries(DIRECT)) {
      const locked = at(lockfile, 'packages', `node_modules/${name}`);
      assert.equal(at(locked, 'version'), dependency.version, `${name} version`);
      assert.equal(at(locked, 'license'), dependency.licence, `${name} licence`);
      assert.equal(at(locked, 'dev'), isDevelopmentOnly(name) ? true : undefined, `${name} is development-only, or not`);
    }
  });

  it('gives every dependency its reason', () => {
    for (const [name, dependency] of Object.entries({ ...DIRECT, ...TRANSITIVE_DEPENDENCIES })) {
      assert.ok(dependency.why.trim().length > 0, name);
    }
  });

  it('accounts for every package in the lockfile exactly once: direct, brought by one, or a platform binary', () => {
    assert.ok(lockedPackages.size > Object.keys(DIRECT).length);
    for (const [name, locked] of lockedPackages) {
      const families = PLATFORM_BINARIES.filter((family) => name.startsWith(family.prefix));
      const homes = [
        Object.hasOwn(DEV_DEPENDENCIES, name),
        Object.hasOwn(RUNTIME_DEPENDENCIES, name),
        Object.hasOwn(TRANSITIVE_DEPENDENCIES, name),
        families.length > 0,
      ].filter(Boolean).length;
      assert.equal(homes, 1, `${name} is listed ${String(homes)} times`);
      assert.equal(families.length <= 1, true, name);
      const expected = isDevelopmentOnly(name) ? true : undefined;
      assert.equal(at(locked, 'dev'), expected, `${name}: development only is ${String(expected === true)}`);
    }
  });

  it('ships only what the runtime dependencies bring, and nothing a development tool brings', () => {
    for (const [name, dependency] of Object.entries(TRANSITIVE_DEPENDENCIES)) {
      if (dependency.ships) assert.ok(Object.hasOwn(RUNTIME_DEPENDENCIES, dependency.from), name);
    }
  });

  it('locks each package brought by a dependency at its version and licence, from the package that brings it', () => {
    for (const [name, dependency] of Object.entries(TRANSITIVE_DEPENDENCIES)) {
      const locked = lockedPackages.get(name);
      assert.equal(at(locked, 'version'), dependency.version, `${name} version`);
      assert.equal(at(locked, 'license'), dependency.licence, `${name} licence`);
      const asked = at(lockedPackages.get(dependency.from), 'dependencies');
      assert.ok(isRecord(asked) && Object.hasOwn(asked, name), `${dependency.from} brings ${name}`);
    }
  });

  it("keeps each tool's platform binaries at the tool's version, counted, and optional", () => {
    for (const family of PLATFORM_BINARIES) {
      const members = [...lockedPackages].filter(([name]) => name.startsWith(family.prefix));
      assert.equal(members.length, family.count, `${family.prefix} count`);
      for (const [name, locked] of members) {
        assert.equal(at(locked, 'version'), family.version, `${name} version`);
        assert.equal(at(locked, 'license'), family.licence, `${name} licence`);
        assert.equal(at(locked, 'optional'), true, `${name} is optional: npm installs only this machine's`);
      }
      assert.equal(family.version, DEV_DEPENDENCIES[family.from].version, `${family.prefix} matches ${family.from}`);
      const listed = at(lockedPackages.get(family.from), 'optionalDependencies');
      assert.ok(isRecord(listed), family.from);
      assert.deepEqual(
        Object.keys(listed).sort(),
        members.map(([name]) => name).sort(),
        `${family.from} lists exactly its family`,
      );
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

  const appNames = [
    ...Object.values(DATABASES).map((database) => database.name),
    ...Object.values(LOCAL_STORAGE_KEYS),
    ...Object.values(CHANNELS),
    ...Object.values(LOCKS),
  ];

  it('names every database, key, channel and lock for the app, SwasthOS', () => {
    for (const name of appNames) assert.match(name, /^swasthos(?:$|[~.])/u, name);
  });

  it('keeps every name unique', () => {
    const names = [
      ...Object.values(DATABASES).map((database) => database.name),
      ...Object.values(LOCAL_STORAGE_KEYS),
      ...Object.values(CHANNELS),
    ];
    assert.equal(new Set(names).size, names.length);
    assert.equal(new Set(Object.values(STORES)).size, Object.keys(STORES).length);
    assert.equal(new Set(Object.values(INDEXES)).size, Object.keys(INDEXES).length);
  });

  it("gives every store one database and one layout, and every database's lock its own name", () => {
    const placed = Object.values(DATABASES).flatMap((database) => [...database.stores]);
    assert.deepEqual([...placed].sort(), Object.values(STORES).sort(), 'each store is in exactly one database');
    assert.deepEqual(Object.keys(STORE_LAYOUTS).sort(), Object.values(STORES).sort());
    const indexed = Object.values(STORE_LAYOUTS).flatMap((layout) => Object.keys(layout.indexes));
    assert.deepEqual(indexed.sort(), Object.values(INDEXES).sort(), 'each index is laid out once');
    assert.equal(LOCKS.device, DATABASES.device.name);
    assert.equal(LOCKS.person, DATABASES.person.name);
  });
});

describe('the format ledger', () => {
  const ledger: FormatLedger = FORMAT_LEDGER;
  const entries: readonly (readonly [string, FormatEntry])[] = [
    ['startupMirror', ledger.startupMirror],
    ['storageHealth', ledger.storageHealth],
    ['deviceOnly', ledger.deviceOnly],
    ['changeNotice', ledger.changeNotice],
    ...Object.entries(ledger.layouts),
    ...Object.entries(ledger.kinds),
    ...Object.entries(ledger.markers),
  ];

  it('has a layout version for every database, and nothing else', () => {
    assert.deepEqual(Object.keys(ledger.layouts).sort(), Object.keys(DATABASES).sort());
  });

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
