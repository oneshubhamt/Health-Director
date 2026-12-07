/**
 * Every place data lives is listed once, in `contracts/canonical-identities.ts` (DATA §2; Ayana's
 * storage registry test). This test reads every file of the app and fails on a storage name written
 * anywhere else: a store, index, database, localStorage key, channel or lock spelt out in the code, or
 * any `swasthos` name. It also holds the list of the startup mirror's readers, so the mirror can never
 * become something the app reads as the truth.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CHANNELS, LOCAL_STORAGE_KEYS, LOCKS } from '../contracts/canonical-identities.ts';
import { ROOT, TEST_FILE, listFirstPartyFiles } from '../tools/repo.ts';

const REGISTRY = 'contracts/canonical-identities.ts';

/** Ways of naming storage directly in code. Each takes a string literal where the registry's name belongs. */
const NAMED_IN_PLACE = [
  { pattern: /\b(?:objectStore|createObjectStore|deleteObjectStore|index|createIndex|deleteIndex)\(\s*['"`]/u, what: 'a store or index named in place' },
  { pattern: /\b(?:transaction)\(\s*(?:\[\s*)?['"`]/u, what: 'a transaction over stores named in place' },
  { pattern: /\b(?:open|deleteDatabase)\(\s*['"`]swasthos/u, what: 'a database named in place' },
  { pattern: /\b(?:getItem|setItem|removeItem)\(\s*['"`]/u, what: 'a localStorage key named in place' },
  { pattern: /\bnew\s+BroadcastChannel\(\s*['"`]/u, what: 'a channel named in place' },
  { pattern: /\blocks\.(?:request|query)\(\s*['"`]/u, what: 'a lock named in place' },
  { pattern: /['"`]swasthos(?:[.~-][^'"`]*)?['"`]/u, what: 'a storage name outside the registry' },
] as const;

/** The app's own files: everything under source/ but the tests beside it. */
const APP_FILES = listFirstPartyFiles().filter((file) => file.startsWith('source/') && file.endsWith('.ts') && !TEST_FILE.test(file));

function read(file: string): string {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

/** The code of a file without its comments, which may name storage to explain it. */
export function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/(^|[^:'"`\\])\/\/.*$/gmu, '$1');
}

/** The faults the registry rule finds in one file's code. */
export function findUnregisteredNames(text: string): string[] {
  const code = withoutComments(text);
  return NAMED_IN_PLACE.filter(({ pattern }) => pattern.test(code)).map(({ what }) => what);
}

describe('the registry of storage names', () => {
  it('finds a name spelt out in place, and passes one taken from the registry', () => {
    for (const fault of [
      "transaction.objectStore('meta')",
      "store.index('kind-day')",
      "database.transaction(['profiles', 'device'], 'readonly')",
      "localStorage.getItem('swasthos.device-only')",
      "new BroadcastChannel('changes')",
      "navigator.locks.request('swasthos', work)",
      "indexedDB.open('swasthos~prof_maa')",
      "const key = 'swasthos.secret-store';",
    ]) {
      assert.ok(findUnregisteredNames(fault).length > 0, fault);
    }
    for (const clean of [
      '/** The device database, `swasthos`. */',
      "// Opens 'swasthos~' databases.",
      'transaction.objectStore(STORES.meta)',
      'store.index(INDEXES.kindDay)',
      "database.transaction([STORES.profiles, STORES.device], 'readonly')",
      'storage.getItem(LOCAL_STORAGE_KEYS.deviceOnly)',
      "'app.name': 'SwasthOS',",
    ]) {
      assert.deepEqual(findUnregisteredNames(clean), [], clean);
    }
  });

  it('is the only place in the app where storage is named', () => {
    assert.ok(APP_FILES.length > 20);
    const found = APP_FILES.flatMap((file) => findUnregisteredNames(read(file)).map((what) => `${file}: ${what}`));
    assert.deepEqual(found, []);
    assert.ok(findUnregisteredNames(read(REGISTRY)).length > 0, 'the registry itself does name them');
  });

  it('has every localStorage key, channel and lock it lists used by the data layer', () => {
    const data = APP_FILES.filter((file) => file.startsWith('source/data/')).map(read).join('\n');
    const boot = read('source/boot.ts');
    for (const key of Object.keys(LOCAL_STORAGE_KEYS)) assert.ok(data.includes(`LOCAL_STORAGE_KEYS.${key}`), key);
    for (const channel of Object.keys(CHANNELS)) assert.ok(data.includes(`CHANNELS.${channel}`), channel);
    for (const lock of Object.keys(LOCKS)) assert.ok(data.includes(`LOCKS.${lock}`), lock);
    assert.ok(!boot.includes('LOCAL_STORAGE_KEYS'), 'the boot script reads the mirror through the data layer');
  });
});

describe('the startup mirror', () => {
  /** The only files that may read the mirror: the boot script, for the first paint, and the data layer. */
  const READERS = new Set(['source/boot.ts', 'source/data/startup-mirror.ts', 'source/domain/startup-mirror.ts']);

  it('is read only by the early boot script for the first paint, and never as the truth', () => {
    const readers = APP_FILES.filter((file) => /\b(?:readStartupMirror|decodeStartupMirror)\s*\(/u.test(read(file)));
    assert.deepEqual(readers.filter((file) => !READERS.has(file)), []);
    assert.ok(readers.includes('source/boot.ts'));
    const repair = read('source/data/startup-mirror.ts');
    assert.match(repair, /decodeStartupMirror\(stored\)\.status === 'newer'/u, "the repair reads it only to leave a newer version's mirror alone");
  });
});
