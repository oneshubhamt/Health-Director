/**
 * The one write path (DATA §2), over an in-memory IndexedDB that follows the browser's rules. Each test
 * is named for the rule it keeps (BUILD §3).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IDBDatabase as FakeIDBDatabase } from 'fake-indexeddb';
import { LOCAL_STORAGE_KEYS, LOCKS } from '../../contracts/canonical-identities.ts';
import { decodeStorageHealth } from '../domain/storage-health.ts';
import { StorageRefused, type Command, type WriteTx } from '../domain/store.ts';
import type { ChangeNotice } from '../domain/change-notice.ts';
import { dayText, instantText } from '../domain/time.ts';
import { createStorage } from './storage.ts';
import { IdbPersonStore } from './person-store.ts';
import { forge } from '../../tests/fixtures/forge.ts';
import { NOTE, TALLY, TEST_KINDS } from '../../tests/fixtures/kinds.ts';
import { settle } from '../../tests/browser/fake-browser.ts';
import { openDevice, rawAll, rawPut, snapshot, withPerson } from '../../tests/browser/setup.ts';

const DAY = dayText(Temporal.PlainDate.from('2026-12-07'));

function command<R>(name: string, run: (tx: WriteTx) => Promise<R>): Command<R> {
  return { name, run };
}

function refused(reason: StorageRefused['reason']): (error: unknown) => boolean {
  return (error) => error instanceof StorageRefused && error.reason === reason;
}

/** Waits, turn by turn, until the condition holds; fails if it never does. */
async function until(condition: () => Promise<boolean>, turns = 200): Promise<void> {
  for (let turn = 0; turn < turns; turn += 1) {
    if (await condition()) return;
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
  assert.fail('The condition never held.');
}

function healthCounter(raw: string | null, profile: string): number | null {
  const reading = decodeStorageHealth(raw);
  if (reading.status !== 'read') return null;
  return Object.entries(reading.value.profiles).find(([id]) => id === profile)?.[1].counter ?? null;
}

describe('the one write path', () => {
  it("commits a command's writes together, each stamped with the batch's counter", async () => {
    const { browser, person } = await withPerson();
    const at = instantText(browser.clock.now.subtract({ hours: 2 }));
    const written = await person.write(
      command('add two', async (tx) => {
        const note = tx.create(NOTE, { text: 'Rest day' });
        const tally = tx.create(TALLY, { count: 3, at, day: DAY });
        return Promise.resolve([note.id, tally.id] as const);
      }),
    );
    assert.equal(written.counter, 2, 'creating the database was batch 1');
    assert.equal(written.changes.length, 2);
    assert.equal(await person.counter(), 2);
    const notes = await person.read((tx) => tx.list(NOTE));
    const tallies = await person.read((tx) => tx.list(TALLY, { day: DAY }));
    const [note] = notes.entries;
    const [tally] = tallies.entries;
    assert.ok(note !== undefined && tally !== undefined && notes.entries.length === 1);
    assert.equal(note.text, 'Rest day');
    assert.equal(note.at, instantText(browser.clock.now), "a record's moment is when it changed");
    assert.equal(tally.at, at, "a fact's moment is when it happened");
    assert.deepEqual(Object.values(note.rev), [2]);
    assert.equal(note.id, written.result[0]);
  });

  it('leaves nothing written when the command throws part-way', async () => {
    const { browser, person, profile } = await withPerson();
    const before = await snapshot(browser, profile);
    await assert.rejects(
      person.write(
        command('fails', async (tx) => {
          tx.create(NOTE, { text: 'first' });
          await tx.list(NOTE);
          tx.create(NOTE, { text: 'second' });
          throw new Error('part-way');
        }),
      ),
      /part-way/u,
    );
    assert.equal(await snapshot(browser, profile), before);
    assert.equal(await person.counter(), 1, 'the counter is not raised');
    assert.equal(healthCounter(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.storageHealth), profile), 1);
  });

  it("leaves nothing written when a value fails its kind's codec part-way", async () => {
    const { browser, person, profile } = await withPerson();
    const before = await snapshot(browser, profile);
    await assert.rejects(
      person.write(
        command('bad count', async (tx) => {
          tx.create(NOTE, { text: 'fine' });
          tx.create(TALLY, { count: -1, at: tx.now, day: DAY });
          await Promise.resolve();
        }),
      ),
      (error: unknown) => refused('invalid')(error) && error instanceof Error && /test-tally\.count/u.test(error.message),
    );
    assert.equal(await snapshot(browser, profile), before);
  });

  it('names the field at fault, and never repeats the value', async () => {
    const { person } = await withPerson();
    const secret = 'x'.repeat(201);
    await assert.rejects(
      person.write(command('long', async (tx) => Promise.resolve(tx.create(NOTE, { text: secret })))),
      (error: unknown) => error instanceof StorageRefused && error.message.includes('test-note.text') && !error.message.includes(secret),
    );
  });

  it('leaves nothing written when the command waits on anything but its own transaction', async () => {
    const { browser, person, profile } = await withPerson();
    const before = await snapshot(browser, profile);
    await assert.rejects(
      person.write(
        command('waits', async (tx) => {
          tx.create(NOTE, { text: 'before the wait' });
          await new Promise((resolve) => {
            setTimeout(resolve, 10);
          });
          tx.create(NOTE, { text: 'after the wait' });
        }),
      ),
    );
    assert.equal(await snapshot(browser, profile), before);
    assert.equal(await person.counter(), 1);
  });

  it("lets an observer join the transaction: its write commits with the command's, and its failure undoes both", async () => {
    const { browser, person, profile } = await withPerson();
    assert.ok(person instanceof IdbPersonStore);
    const seen: string[] = [];
    const stop = person.observe((transaction, change) => {
      seen.push(`${change.kind}:${change.after === null ? 'gone' : 'there'}`);
      transaction.objectStore('meta').put({ key: 'observed', id: change.id });
    });
    await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'seen' }))));
    assert.deepEqual(seen, ['test-note:there']);
    const meta = await rawAll(browser, profile, 'meta');
    assert.ok(meta.some((entry) => typeof entry === 'object' && entry !== null && Reflect.get(entry, 'key') === 'observed'));
    stop();

    const before = await snapshot(browser, profile);
    person.observe(() => {
      throw new Error('observer failed');
    });
    await assert.rejects(person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'lost' })))), /observer failed/u);
    assert.equal(await snapshot(browser, profile), before);
  });

  it('never overwrites newer work: a write from a stale reading is refused', async () => {
    const { person } = await withPerson();
    const { result: note } = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one' }))));
    await person.write(command('edit', async (tx) => tx.replace(NOTE, note, { text: 'two' })));
    await assert.rejects(person.write(command('stale edit', async (tx) => tx.replace(NOTE, note, { text: 'three' }))), refused('stale'));
    await assert.rejects(person.write(command('stale remove', async (tx) => tx.remove(NOTE, note))), refused('stale'));
    const after = await person.read((tx) => tx.get(NOTE, note.id));
    assert.equal(after?.text, 'two');
  });

  it('refuses a replayed command rather than applying it twice', async () => {
    const { person } = await withPerson();
    const { result: note } = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one' }))));
    const edit = command('edit', async (tx) => tx.replace(NOTE, note, { text: 'edited' }));
    await person.write(edit);
    await assert.rejects(person.write(edit), refused('stale'));
  });

  it('asks for strict durability on every write', async () => {
    const { person } = await withPerson();
    const asked: unknown[] = [];
    const original: unknown = Reflect.get(FakeIDBDatabase.prototype, 'transaction');
    assert.ok(typeof original === 'function');
    Reflect.set(FakeIDBDatabase.prototype, 'transaction', function patched(this: unknown, ...args: unknown[]): unknown {
      asked.push({ mode: args[1], options: args[2] });
      const transaction: unknown = Reflect.apply(original, this, args);
      return transaction;
    });
    try {
      await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'durable' }))));
    } finally {
      Reflect.set(FakeIDBDatabase.prototype, 'transaction', original);
    }
    assert.deepEqual(asked, [{ mode: 'readwrite', options: { durability: 'strict' } }]);
  });

  it('raises the counter only for a batch that changed something', async () => {
    const { person } = await withPerson();
    const written = await person.write(command('nothing', async (tx) => tx.setSetting('lang', 'hi', await tx.setting('lang'))));
    assert.deepEqual(written.changes, []);
    assert.equal(written.counter, null);
    assert.equal(await person.counter(), 1);
  });

  it('sees its own writes while it runs: in a listing, and by id', async () => {
    const { person } = await withPerson();
    const { result } = await person.write(
      command('add then look', async (tx) => {
        const created = tx.create(TALLY, { count: 1, at: tx.now, day: DAY, occ: 'item:2026-12-07:breakfast' });
        const listed = await tx.list(TALLY, { day: DAY });
        const found = await tx.get(TALLY, created.id);
        await tx.remove(TALLY, created);
        const afterRemove = await tx.list(TALLY);
        return { listed: listed.entries.length, found: found?.count, afterRemove: afterRemove.entries.length };
      }),
    );
    assert.deepEqual(result, { listed: 1, found: 1, afterRemove: 0 });
  });
});

describe('settings through the write path', () => {
  it('refuses a stale setting, a wrong value, and writes nothing for the same value', async () => {
    const { person } = await withPerson();
    const seen = await person.read((tx) => tx.setting('theme'));
    assert.equal(seen?.value, 'auto');
    await person.write(command('dark', async (tx) => tx.setSetting('theme', 'dark', seen)));
    await assert.rejects(person.write(command('stale', async (tx) => tx.setSetting('theme', 'light', seen))), refused('stale'));
    await assert.rejects(
      person.write(command('wrong', async (tx) => tx.setSetting('theme', forge('sepia', 'dark' as const), await tx.setting('theme')))),
      refused('invalid'),
    );
    assert.equal((await person.read((tx) => tx.setting('theme')))?.value, 'dark');
  });
});

describe('data this version cannot read', () => {
  it('is held: kept out of reads, refused for writes, and left exactly as it was', async () => {
    const { browser, person, profile, device } = await withPerson();
    const { result: note } = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'mine' }))));
    const newer = { ...note, id: '00000000-0000-4000-8000-0000000000aa', v: 2, text: 'from a newer version', added: [1, 2] };
    const unknownKind = { ...note, id: '00000000-0000-4000-8000-0000000000bb', kind: 'test-future' };
    const damaged = { ...note, id: '00000000-0000-4000-8000-0000000000cc', text: 7 };
    await rawPut(browser, profile, 'records', [newer, unknownKind, damaged]);
    const newerSetting = { id: 'theme', kind: 'setting', v: 2, at: note.at, rev: note.rev, value: { mode: 'sepia' } };
    await rawPut(browser, profile, 'settings', [newerSetting]);
    const before = await snapshot(browser, profile);

    const listing = await person.read((tx) => tx.list(NOTE));
    assert.deepEqual(listing.entries.map((entry) => entry.id), [note.id]);
    assert.equal(listing.held, 2, 'the newer and the damaged note are held; the unknown kind is not a note');
    await assert.rejects(person.read((tx) => tx.get(NOTE, newer.id)), refused('held'));
    const settings = await person.read((tx) => tx.settings());
    assert.deepEqual(settings.held, ['theme']);

    const heldNote = { ...note, id: newer.id };
    await assert.rejects(person.write(command('edit held', async (tx) => tx.replace(NOTE, heldNote, { text: 'over it' }))), refused('held'));
    await assert.rejects(person.write(command('remove held', async (tx) => tx.remove(NOTE, heldNote))), refused('held'));
    await assert.rejects(person.write(command('set held', async (tx) => tx.setSetting('theme', 'dark', null))), refused('held'));
    assert.equal(await snapshot(browser, profile), before, 'nothing held was changed');

    const census = await person.census();
    assert.deepEqual(census.counts, { setting: 4, 'test-note': 1 });
    assert.deepEqual(census.held.map((held) => `${held.kind ?? '?'}:${held.why}`).sort(), [
      'setting:newer-format',
      'test-future:unknown-kind',
      'test-note:newer-format',
      'test-note:unreadable',
    ]);
    assert.ok(!JSON.stringify(census).includes('from a newer version'), 'the census holds no content');
    device.close();
  });
});

describe('reverting', () => {
  it('reverses a create, a replace and a remove, and leaves no trace of the content', async () => {
    const { person } = await withPerson();
    const added = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one', pinned: true }))));
    await person.write(command('undo add', async (tx) => tx.revert(added.changes)));
    assert.equal((await person.read((tx) => tx.list(NOTE))).entries.length, 0);

    const { result: note } = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'kept' }))));
    const edited = await person.write(command('edit', async (tx) => tx.replace(NOTE, note, { text: 'changed' })));
    await person.write(command('undo edit', async (tx) => tx.revert(edited.changes)));
    const restored = await person.read((tx) => tx.get(NOTE, note.id));
    assert.deepEqual({ text: restored?.text, pinned: restored?.pinned }, { text: 'kept', pinned: undefined });

    const current = await person.read((tx) => tx.get(NOTE, note.id));
    assert.ok(current !== null);
    const removed = await person.write(command('remove', async (tx) => tx.remove(NOTE, current)));
    await person.write(command('undo remove', async (tx) => tx.revert(removed.changes)));
    assert.equal((await person.read((tx) => tx.get(NOTE, note.id)))?.text, 'kept', 'the same id comes back');
  });

  it('refuses to revert over a change made since, and changes nothing', async () => {
    const { browser, person, profile } = await withPerson();
    const { result: note } = await person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'one' }))));
    const edited = await person.write(command('edit', async (tx) => tx.replace(NOTE, note, { text: 'two' })));
    const now = await person.read((tx) => tx.get(NOTE, note.id));
    assert.ok(now !== null);
    await person.write(command('edit again', async (tx) => tx.replace(NOTE, now, { text: 'three' })));
    const before = await snapshot(browser, profile);
    await assert.rejects(person.write(command('undo', async (tx) => tx.revert(edited.changes))), refused('stale'));
    assert.equal(await snapshot(browser, profile), before);
  });
});

describe('two tabs', () => {
  it('serialise their writes under the Web Lock and tell each other what changed', async () => {
    const { browser, profile, device } = await withPerson();
    const tabA = createStorage(browser.tab(), TEST_KINDS);
    const tabB = createStorage(browser.tab(), TEST_KINDS);
    const [openA, openB] = await Promise.all([tabA.openPerson(profile, device.device), tabB.openPerson(profile, device.device)]);
    assert.ok(openA.status === 'open' && openB.status === 'open');
    const heard: ChangeNotice[] = [];
    tabB.onNotice((notice) => heard.push(notice));

    const both = await Promise.all(
      Array.from({ length: 6 }, (_, index) => {
        const store = index % 2 === 0 ? openA.store : openB.store;
        return store.write(command(`add ${String(index)}`, async (tx) => Promise.resolve(tx.create(NOTE, { text: `note ${String(index)}` }))));
      }),
    );
    assert.deepEqual(both.map((written) => written.counter).sort((a, b) => Number(a) - Number(b)), [2, 3, 4, 5, 6, 7]);
    assert.equal((await openA.store.read((tx) => tx.list(NOTE))).entries.length, 6);
    await settle();
    assert.deepEqual(
      heard.map((notice) => (notice.database === 'person' ? notice.counter : 0)).sort((a, b) => a - b),
      [2, 4, 6],
      "tab B hears tab A's writes, never its own",
    );
    tabA.close();
    tabB.close();
    browser.close();
  });

  it("waits behind another tab's write lock, and writes nothing until the other tab lets go", async () => {
    const { browser, person, profile } = await withPerson();
    const name = `${LOCKS.person}${profile}`;
    const letGo: (() => void)[] = [];
    const holding = new Promise<void>((resolve) => {
      letGo.push(resolve);
    });
    const order: string[] = [];
    await new Promise<void>((held) => {
      void navigator.locks.request(name, async () => {
        held();
        await holding;
        order.push('the other tab let go');
      });
    });
    const before = await snapshot(browser, profile);
    const writing = person.write(command('add', async (tx) => Promise.resolve(tx.create(NOTE, { text: 'after the other tab' }))));
    await until(async () => (await navigator.locks.query()).pending?.some((lock) => lock.name === name) === true);
    assert.equal(await snapshot(browser, profile), before, 'nothing is written while the other tab holds the lock');
    for (const free of letGo) free();
    const written = await writing;
    order.push('written');
    assert.deepEqual(order, ['the other tab let go', 'written']);
    assert.equal(written.counter, 2);
  });

  it('opens the device database once per tab, with one device id', async () => {
    const { browser, storage } = await withPerson();
    const other = createStorage(browser.tab(), TEST_KINDS);
    const [first, second] = await Promise.all([openDevice(storage), openDevice(other)]);
    assert.equal(first.device, second.device);
    other.close();
  });
});
