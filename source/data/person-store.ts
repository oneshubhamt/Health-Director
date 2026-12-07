/**
 * One person's database, `swasthos~<profile id>`, and the one write path (DATA §2).
 *
 * A command runs under the person's Web Lock, in one read-write transaction over every store, asking
 * for strict durability. Its reads go to the database as they happen; its writes are gathered, checked
 * by their kinds' codecs and against the entry as the command saw it, and applied together, in the same
 * moment, when the command finishes, with the observers' writes and the raised change counter. So:
 *
 * - a command that throws, or a codec that refuses, leaves nothing written;
 * - a command that waits on anything but its own transaction finds the transaction finished, and its
 *   writes are refused before any is made;
 * - an entry that changed since it was read is not overwritten (data rule 2);
 * - an entry this version cannot read is never written (data rule 4).
 *
 * Only after the transaction commits are the storage-health marker written and the other tabs told.
 */

import { DATABASES, INDEXES, LOCKS, STORES } from '../../contracts/canonical-identities.ts';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import type { PersonStoreName } from '../domain/change-notice.ts';
import { isPlainObject } from '../domain/codec.ts';
import type { DeviceId } from '../domain/device-id.ts';
import { sameRev, stampRev, type Envelope, type Rev } from '../domain/envelope.ts';
import { readAnyEntry, readKind, type AnyKind, type Held, type KindDeclaration, type Reading } from '../domain/kinds.ts';
import { readCounterMarker, type CounterMarker } from '../domain/markers.ts';
import type { ProfileId } from '../domain/profile-id.ts';
import {
  isSettingKey,
  readSetting,
  settingCodec,
  settingEntryCodec,
  SETTING_FORMAT,
  SETTING_KEYS,
  type SettingEntry,
  type SettingKey,
  type SettingValues,
} from '../domain/settings.ts';
import {
  StorageRefused,
  type Census,
  type Change,
  type Command,
  type Listing,
  type PersonStore,
  type ReadTx,
  type SettingsSnapshot,
  type Written,
  type WriteTx,
} from '../domain/store.ts';
import { instantText, type IsoDay, type IsoInstant } from '../domain/time.ts';
import type { StorageEnvironment } from './environment.ts';
import { abortQuietly, readAll, readOne, transactionDone, withLock } from './idb.ts';
import type { Notices } from './notices.ts';
import { noteGoodWrite } from './storage-health.ts';

const ALL_STORES = DATABASES.person.stores;
type EntryStoreName = 'records' | 'facts' | 'settings';

/**
 * Something that joins the write path's transaction: the sync engine's `changes.record(tx, kind, key)`
 * (DATA §2). It is called for each change, after the command's writes are made and before the
 * transaction can commit; anything it writes commits with them, and if it throws nothing commits.
 */
export type WriteObserver = (transaction: IDBTransaction, change: Change) => void;

/** A write waiting to be applied: the entry as stored before the command, and as it will be. */
interface Pending {
  readonly store: EntryStoreName;
  readonly kind: string;
  readonly id: string;
  /** As stored when the command began (`null`: there was none). */
  readonly before: Envelope | null;
  after: Envelope | null;
}

function pendingKey(store: EntryStoreName, id: string): string {
  return `${store}\u0000${id}`;
}

const HELD_WHY: Readonly<Record<Held['why'], string>> = {
  'newer-format': 'is in a newer format',
  'unknown-kind': 'is of a kind this version does not know',
  unreadable: 'cannot be read',
};

function refusedAsHeld(held: Held): StorageRefused {
  const what = [held.kind ?? 'entry', held.id].filter((part) => part !== null).join(' ');
  return new StorageRefused('held', `The ${what} ${HELD_WHY[held.why]}, so it is held, not changed.`);
}

function sameVersion(current: Envelope, seen: Envelope): boolean {
  return current.kind === seen.kind && current.v === seen.v && sameRev(current.rev, seen.rev);
}

/** What one command does to the database: its reads, and its gathered writes. */
class Batch {
  readonly pending = new Map<string, Pending>();
  readonly order: string[] = [];
  readonly transaction: IDBTransaction;
  /** The counter this batch will commit as; every entry it writes carries it in its version vector. */
  readonly counter: number;
  readonly now: IsoInstant;

  constructor(transaction: IDBTransaction, counter: number, now: IsoInstant) {
    this.transaction = transaction;
    this.counter = counter;
    this.now = now;
  }

  /** The entry as the command now sees it: its own pending write, or the stored one. */
  async current(store: EntryStoreName, id: string): Promise<{ readonly raw: unknown; readonly pending: boolean }> {
    const waiting = this.pending.get(pendingKey(store, id));
    if (waiting !== undefined) return { raw: waiting.after ?? undefined, pending: true };
    return { raw: await readOne(this.transaction.objectStore(store), id), pending: false };
  }

  record(store: EntryStoreName, kind: string, id: string, before: Envelope | null, after: Envelope | null): void {
    const key = pendingKey(store, id);
    const waiting = this.pending.get(key);
    if (waiting === undefined) {
      this.pending.set(key, { store, kind, id, before, after });
      this.order.push(key);
    } else {
      waiting.after = after;
    }
  }

  /** The changes, in order, leaving out any entry that ends as it began. */
  changes(): Change[] {
    const changes: Change[] = [];
    for (const key of this.order) {
      const waiting = this.pending.get(key);
      if (waiting === undefined || (waiting.before === null && waiting.after === null)) continue;
      changes.push({ store: waiting.store, kind: waiting.kind, id: waiting.id, before: waiting.before, after: waiting.after });
    }
    return changes;
  }

  /**
   * Makes every gathered write, the observers' writes and the raised counter, all in this one moment.
   * If the transaction has already finished (the command waited on something else), the first request
   * throws and nothing is written.
   */
  apply(changes: readonly Change[], observers: readonly WriteObserver[], marker: CounterMarker): void {
    for (const change of changes) {
      const store = this.transaction.objectStore(change.store);
      if (change.after === null) store.delete(change.id);
      else if (change.before === null) store.add(change.after);
      else store.put(change.after);
    }
    for (const change of changes) {
      for (const observer of observers) observer(this.transaction, change);
    }
    this.transaction.objectStore(STORES.meta).put(marker);
  }
}

/** Reading through a transaction, seeing a command's own gathered writes when there is a batch. */
class Reader implements ReadTx {
  protected readonly owner: IdbPersonStore;
  protected readonly transaction: IDBTransaction;
  protected readonly batch: Batch | null;

  constructor(owner: IdbPersonStore, transaction: IDBTransaction, batch: Batch | null) {
    this.owner = owner;
    this.transaction = transaction;
    this.batch = batch;
  }

  async get<E extends Envelope>(kind: KindDeclaration<E>, id: string): Promise<E | null> {
    this.owner.assertKind(kind);
    const { raw } = this.batch === null
      ? { raw: await readOne(this.transaction.objectStore(kind.store), id) }
      : await this.batch.current(kind.store, id);
    if (raw === undefined) return null;
    const reading = readKind(kind, raw);
    if (reading.status === 'held') throw refusedAsHeld(reading.held);
    return reading.entry;
  }

  async list<E extends Envelope>(kind: KindDeclaration<E>, options?: { readonly day?: IsoDay }): Promise<Listing<E>> {
    this.owner.assertKind(kind);
    const store = this.transaction.objectStore(kind.store);
    const day = options?.day;
    let raws: readonly unknown[];
    if (kind.store === 'records') {
      raws = await readAll(store.index(INDEXES.kind), kind.kind);
    } else if (day === undefined) {
      raws = await readAll(store.index(INDEXES.kindDay), this.owner.keyRanges.bound([kind.kind], [kind.kind, []]));
    } else {
      raws = await readAll(store.index(INDEXES.kindDay), [kind.kind, day]);
    }
    const entries: E[] = [];
    let held = 0;
    for (const raw of raws) {
      const id: unknown = isPlainObject(raw) ? raw['id'] : undefined;
      if (typeof id === 'string' && this.batch?.pending.has(pendingKey(kind.store, id)) === true) continue;
      const reading = readKind(kind, raw);
      if (reading.status === 'read') entries.push(reading.entry);
      else held += 1;
    }
    for (const waiting of this.batch?.pending.values() ?? []) {
      if (waiting.store !== kind.store || waiting.after === null || waiting.after.kind !== kind.kind) continue;
      const reading = readKind(kind, waiting.after);
      if (reading.status !== 'read') continue;
      if (day !== undefined && Reflect.get(reading.entry, 'day') !== day) continue;
      entries.push(reading.entry);
    }
    return { entries, held };
  }

  async setting<K extends SettingKey>(key: K): Promise<SettingEntry<K> | null> {
    const { raw } = this.batch === null
      ? { raw: await readOne(this.transaction.objectStore(STORES.settings), key) }
      : await this.batch.current('settings', key);
    if (raw === undefined) return null;
    const reading = readSetting(key, raw);
    if (reading.status === 'held') throw refusedAsHeld(reading.held);
    return reading.entry;
  }

  async settings(): Promise<SettingsSnapshot> {
    const entries: SettingEntry[] = [];
    const held: SettingKey[] = [];
    await Promise.all(
      SETTING_KEYS.map(async (key) => {
        try {
          const entry = await this.setting(key);
          if (entry !== null) entries.push(entry);
        } catch (error) {
          if (error instanceof StorageRefused && error.reason === 'held') held.push(key);
          else throw error;
        }
      }),
    );
    entries.sort((a, b) => (a.id < b.id ? -1 : 1));
    return { entries, held: held.sort() };
  }
}

/** Reading and writing, for one command. */
class Writer extends Reader implements WriteTx {
  readonly now: IsoInstant;
  private readonly writes: Batch;

  constructor(owner: IdbPersonStore, batch: Batch) {
    super(owner, batch.transaction, batch);
    this.writes = batch;
    this.now = batch.now;
  }

  create<E extends Envelope, C>(kind: KindDeclaration<E, C>, content: C): E {
    this.owner.assertKind(kind);
    const checked = kind.content.decode(content, kind.kind);
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    const own: unknown = checked.value;
    if (!isPlainObject(own)) throw new StorageRefused('invalid', `${kind.kind} is not an object`);
    const entry = this.stamp(kind, own, this.owner.newId(), null);
    this.writes.record(kind.store, kind.kind, entry.id, null, entry);
    return entry;
  }

  async replace<E extends Envelope, C>(kind: KindDeclaration<E, C>, seen: E, content: C): Promise<E> {
    this.owner.assertKind(kind);
    const current = await this.expect(kind.store, kind, seen);
    const checked = kind.content.decode(content, kind.kind);
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    const own: unknown = checked.value;
    if (!isPlainObject(own)) throw new StorageRefused('invalid', `${kind.kind} is not an object`);
    const entry = this.stamp(kind, own, current.id, current.rev);
    this.record(kind.store, kind.kind, current, entry);
    return entry;
  }

  async remove<E extends Envelope>(kind: KindDeclaration<E>, seen: E): Promise<void> {
    this.owner.assertKind(kind);
    const current = await this.expect(kind.store, kind, seen);
    this.record(kind.store, kind.kind, current, null);
  }

  async setSetting<K extends SettingKey>(key: K, value: SettingValues[K], seen: SettingEntry<K> | null): Promise<SettingEntry<K>> {
    const checked = settingCodec(key).decode(value, `setting.${key}`);
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    const current = await this.setting(key);
    if (seen === null ? current !== null : current === null || !sameVersion(current, seen)) {
      throw new StorageRefused('stale', `The setting ${key} changed since it was read.`);
    }
    if (current !== null && Object.is(current.value, checked.value)) return current;
    const entry = this.checkedSetting(key, {
      id: key,
      kind: 'setting',
      v: SETTING_FORMAT.current,
      at: this.now,
      rev: stampRev(current?.rev ?? null, this.owner.device, this.writes.counter),
      value: checked.value,
    });
    this.record('settings', 'setting', current, entry);
    return entry;
  }

  async revert(changes: readonly Change[]): Promise<void> {
    for (let at = changes.length - 1; at >= 0; at -= 1) {
      const change = changes[at];
      if (change === undefined) continue;
      const { raw } = await this.writes.current(change.store, change.id);
      const current = this.readStored(change.store, change.id, raw);
      if (change.after === null ? current !== null : current === null || !sameVersion(current, change.after)) {
        throw new StorageRefused('stale', `The ${change.kind} ${change.id} changed since, so it was not undone.`);
      }
      if (change.before === null) {
        this.record(change.store, change.kind, current, null);
        continue;
      }
      const restored = this.restamp(change.store, change.before, current?.rev ?? change.before.rev);
      this.record(change.store, change.kind, current, restored);
    }
  }

  /** The entry `seen` stands for, as stored now; refused if it is gone, held or changed. */
  private async expect<E extends Envelope>(store: EntryStoreName, kind: KindDeclaration<E>, seen: E): Promise<E> {
    const current = await this.get(kind, seen.id);
    if (current === null || current.kind !== kind.kind || !sameVersion(current, seen)) {
      throw new StorageRefused('stale', `The ${kind.kind} ${seen.id} changed since it was read.`);
    }
    if (store !== kind.store) throw new StorageRefused('unknown-kind', `${kind.kind} is not kept in ${store}.`);
    return current;
  }

  /** Gathers a write; `current` is the entry as the command now sees it (on first touch, as stored). */
  private record(store: EntryStoreName, kind: string, current: Envelope | null, after: Envelope | null): void {
    const id = current?.id ?? after?.id;
    if (id === undefined) return;
    this.writes.record(store, kind, id, current, after);
  }

  /** A whole entry from content: the envelope stamped with this batch's counter and, for a record, now. */
  private stamp<E extends Envelope>(kind: KindDeclaration<E>, own: Readonly<Record<string, unknown>>, id: string, rev: Rev | null): E {
    const envelope = {
      id,
      kind: kind.kind,
      v: kind.format.current,
      rev: stampRev(rev, this.owner.device, this.writes.counter),
    };
    const raw = kind.store === 'records' ? { ...own, ...envelope, at: this.now } : { ...own, ...envelope };
    const checked = kind.entry.decode(raw, kind.kind);
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    return checked.value;
  }

  /** An earlier entry brought back, stamped as changed now by this device. */
  private restamp(store: EntryStoreName, before: Envelope, rev: Rev): Envelope {
    const raw: Record<string, unknown> = { ...before, rev: stampRev(rev, this.owner.device, this.writes.counter) };
    if (store !== 'facts') raw['at'] = this.now;
    const reading = this.owner.readStored(store, raw);
    if (reading.status === 'held') throw refusedAsHeld(reading.held);
    return reading.entry;
  }

  private readStored(store: EntryStoreName, id: string, raw: unknown): Envelope | null {
    if (raw === undefined) return null;
    const reading = this.owner.readStored(store, raw);
    if (reading.status === 'held') throw refusedAsHeld({ ...reading.held, id });
    return reading.entry;
  }

  private checkedSetting<K extends SettingKey>(key: K, raw: unknown): SettingEntry<K> {
    const checked = settingEntryCodec(key).decode(raw, `setting.${key}`);
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    return checked.value;
  }
}

export class IdbPersonStore implements PersonStore {
  readonly profile: ProfileId;
  readonly device: DeviceId;
  readonly access: 'read-write' | 'read-only';
  private readonly database: IDBDatabase;
  private readonly environment: StorageEnvironment;
  private readonly notices: Notices;
  private readonly kinds: readonly AnyKind[];
  private readonly observers: WriteObserver[] = [];
  private closed = false;

  constructor(options: {
    readonly database: IDBDatabase;
    readonly profile: ProfileId;
    readonly device: DeviceId;
    readonly access: 'read-write' | 'read-only';
    readonly environment: StorageEnvironment;
    readonly notices: Notices;
    readonly kinds: readonly AnyKind[];
  }) {
    this.database = options.database;
    this.profile = options.profile;
    this.device = options.device;
    this.access = options.access;
    this.environment = options.environment;
    this.notices = options.notices;
    this.kinds = options.kinds;
    // Another tab is upgrading the database: let it, and stop using this connection.
    this.database.addEventListener('versionchange', () => {
      this.close();
    });
  }

  get keyRanges(): StorageEnvironment['keyRanges'] {
    return this.environment.keyRanges;
  }

  newId(): string {
    return this.environment.randomUUID();
  }

  /** Adds something that joins every write's transaction (the sync engine's hook). */
  observe(observer: WriteObserver): () => void {
    this.observers.push(observer);
    return () => {
      const at = this.observers.indexOf(observer);
      if (at !== -1) this.observers.splice(at, 1);
    };
  }

  assertKind(kind: AnyKind): void {
    if (!this.kinds.includes(kind)) throw new StorageRefused('unknown-kind', `${kind.kind} is not in this store's table of kinds.`);
  }

  /** Reads a stored record, fact or setting, whatever its kind. */
  readStored(store: EntryStoreName, raw: unknown): Reading<Envelope> {
    if (store !== 'settings') return readAnyEntry(this.kinds, store, raw);
    const id: unknown = isPlainObject(raw) ? raw['id'] : undefined;
    if (!isSettingKey(id)) return readAnyEntry([], 'records', raw);
    return readSetting(id, raw);
  }

  async read<R>(reader: (tx: ReadTx) => Promise<R>): Promise<R> {
    this.assertOpen();
    const transaction = this.database.transaction([...ALL_STORES], 'readonly');
    return reader(new Reader(this, transaction, null));
  }

  async write<R>(command: Command<R>): Promise<Written<R>> {
    if (this.access === 'read-only') {
      throw new StorageRefused('read-only', "This person's database was written by a newer version of the app.");
    }
    this.assertOpen();
    const written = await withLock(this.environment, `${LOCKS.person}${this.profile}`, async () => {
      const transaction = this.database.transaction([...ALL_STORES], 'readwrite', { durability: 'strict' });
      const done = transactionDone(transaction);
      // Handled at once, so an abort while the command runs is reported by the command, not as unhandled.
      void done.catch(() => undefined);
      let changes: Change[] = [];
      let result: R;
      let counter: number;
      try {
        const marker = await this.counterIn(transaction);
        counter = marker.value + 1;
        const batch = new Batch(transaction, counter, instantText(this.environment.now()));
        result = await command.run(new Writer(this, batch));
        changes = batch.changes();
        if (changes.length > 0) {
          batch.apply(changes, this.observers, {
            key: 'counter',
            v: FORMAT_LEDGER.markers.counter.current,
            device: this.device,
            value: counter,
          });
        }
      } catch (error) {
        abortQuietly(transaction);
        await done.catch(() => undefined);
        throw error;
      }
      await done;
      // Still under the lock, so no other tab's write comes between this commit and its marker and notice.
      if (changes.length > 0) this.afterCommit(counter, changes);
      return { result, changes, counter: changes.length > 0 ? counter : null };
    });
    return written;
  }

  async census(): Promise<Census> {
    this.assertOpen();
    const transaction = this.database.transaction([...ALL_STORES], 'readonly');
    const counts: Record<string, number> = {};
    const held: Held[] = [];
    for (const store of [STORES.records, STORES.facts, STORES.settings] as const) {
      for (const raw of await readAll(transaction.objectStore(store))) {
        const reading = this.readStored(store, raw);
        if (reading.status === 'held') {
          held.push(reading.held);
          continue;
        }
        counts[reading.entry.kind] = (counts[reading.entry.kind] ?? 0) + 1;
      }
    }
    return { counts, held };
  }

  async counter(): Promise<number> {
    this.assertOpen();
    const transaction = this.database.transaction(STORES.meta, 'readonly');
    return (await this.counterIn(transaction)).value;
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.database.close();
  }

  private assertOpen(): void {
    if (this.closed) throw new Error("This person's database was closed, because another tab is upgrading it. Reload the page.");
  }

  private async counterIn(transaction: IDBTransaction): Promise<CounterMarker> {
    const reading = readCounterMarker(await readOne(transaction.objectStore(STORES.meta), 'counter'));
    if (reading.status !== 'read') throw new Error("This person's database has lost its change counter.");
    return reading.entry;
  }

  private afterCommit(counter: number, changes: readonly Change[]): void {
    noteGoodWrite(this.environment, this.device, this.profile, counter, instantText(this.environment.now()));
    const stores = [...new Set(changes.map((change): PersonStoreName => change.store))].sort();
    this.notices.post({ v: FORMAT_LEDGER.changeNotice.current, database: 'person', profile: this.profile, counter, stores });
  }
}
