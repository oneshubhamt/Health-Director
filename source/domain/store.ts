/**
 * The ports between the app and the data layer (BUILD §1, rules 2 and 4). `app/` may not import
 * `data/`, and `data/` may not import `app/`; both may import `domain/`, so the interfaces live here.
 * The composition root (`source/root.ts`) hands the data layer's implementations to the app.
 *
 * Writing has one path (DATA §2): a command reads, decides and writes in one transaction, whole or not
 * at all, every value checked by its kind's codec. A screen never writes; it asks the app to run a
 * command.
 */

import type { ChangeNotice } from './change-notice.ts';
import type { DeviceId } from './device-id.ts';
import type { DeviceOnly } from './device-only.ts';
import type { Envelope } from './envelope.ts';
import type { Held, KindDeclaration } from './kinds.ts';
import type { LocalReading } from './local-marker.ts';
import type { ProfileEntry } from './profile.ts';
import type { ProfileId } from './profile-id.ts';
import type { SettingEntry, SettingKey, SettingValues } from './settings.ts';
import type { StartupMirror } from './startup-mirror.ts';
import type { StorageHealthMarker } from './storage-health.ts';
import type { IsoDay, IsoInstant } from './time.ts';

/** Why the data layer refused to do something. Each says where, never what anyone wrote. */
export type RefusalReason =
  /** The entry changed since it was read: newer work is never overwritten (data rule 2). */
  | 'stale'
  /** The entry is in a format this version cannot read, so it is held, not changed (data rule 4). */
  | 'held'
  /** The value does not pass its kind's codec. */
  | 'invalid'
  /** The database was written by a newer version of the app, so it is read but never written. */
  | 'read-only'
  /** The kind is not in this store's table of kinds. */
  | 'unknown-kind';

export class StorageRefused extends Error {
  override readonly name = 'StorageRefused';
  readonly reason: RefusalReason;

  constructor(reason: RefusalReason, message: string) {
    super(message);
    this.reason = reason;
  }
}

/** Entries of one kind, and how many of that kind are held because this version cannot read them. */
export interface Listing<E> {
  readonly entries: readonly E[];
  /** Unknown is not empty (data rule 1): a listing with held entries is not the whole story. */
  readonly held: number;
}

/** The person's settings as stored: each one that is there and readable, and the keys that are held. */
export interface SettingsSnapshot {
  readonly entries: readonly SettingEntry[];
  readonly held: readonly SettingKey[];
}

/** Reading a person's data, inside one transaction. */
export interface ReadTx {
  /** The entry with this id, or `null` if there is none. A held entry refuses (`held`), rather than read as absent. */
  get<E extends Envelope>(kind: KindDeclaration<E>, id: string): Promise<E | null>;
  /** Every readable entry of a kind, or of a fact kind on one day. */
  list<E extends Envelope>(kind: KindDeclaration<E>, options?: { readonly day?: IsoDay }): Promise<Listing<E>>;
  setting<K extends SettingKey>(key: K): Promise<SettingEntry<K> | null>;
  settings(): Promise<SettingsSnapshot>;
}

/** What one write changed in one entry: as it was, and as it is now (`null` for none). */
export interface Change {
  readonly store: 'records' | 'facts' | 'settings';
  readonly kind: string;
  readonly id: string;
  readonly before: Envelope | null;
  readonly after: Envelope | null;
}

/**
 * Reading and writing, inside one transaction. Writes are gathered and applied together when the
 * command finishes, so a command that fails part-way, or waits on anything but its own transaction,
 * leaves nothing written. Every write checks that the entry is still as the command saw it.
 */
export interface WriteTx extends ReadTx {
  /** The moment this command runs: every record it changes is stamped with it. */
  readonly now: IsoInstant;
  /** A new entry with a fresh id. For a fact, `content` says when it happened and its day. */
  create<E extends Envelope, C>(kind: KindDeclaration<E, C>, content: C): E;
  /** Replaces `seen` with new content; refused as `stale` if the stored entry is no longer `seen`. */
  replace<E extends Envelope, C>(kind: KindDeclaration<E, C>, seen: E, content: C): Promise<E>;
  /** Removes `seen`; refused as `stale` if it changed since. */
  remove<E extends Envelope>(kind: KindDeclaration<E>, seen: E): Promise<void>;
  /** Sets a setting; `seen` is the entry the decision was made on (`null` if there was none). */
  setSetting<K extends SettingKey>(key: K, value: SettingValues[K], seen: SettingEntry<K> | null): Promise<SettingEntry<K>>;
  /**
   * Reverses earlier changes, newest first: each entry must still be as that write left it, or the
   * whole undo is refused as `stale`, so undo never overwrites newer work.
   */
  revert(changes: readonly Change[]): Promise<void>;
}

/** One way to change a person's data: it reads, decides and writes in one transaction. */
export interface Command<R> {
  /** A name for diagnostics. */
  readonly name: string;
  run(tx: WriteTx): Promise<R>;
}

export interface Written<R> {
  readonly result: R;
  /** What changed, in the order it was changed; empty if the command wrote nothing. */
  readonly changes: readonly Change[];
  /** This device's change counter after the write, or `null` if nothing was written. */
  readonly counter: number | null;
}

/** Counts per kind, for diagnostics; held entries are listed by where they are, never what they hold. */
export interface Census {
  readonly counts: Readonly<Record<string, number>>;
  readonly held: readonly Held[];
}

/** One person's database. */
export interface PersonStore {
  readonly profile: ProfileId;
  readonly device: DeviceId;
  /** `read-only` when the database was laid out by a newer version: it is read, never written. */
  readonly access: 'read-write' | 'read-only';
  read<R>(reader: (tx: ReadTx) => Promise<R>): Promise<R>;
  /** Runs a command under the person's write lock, in one strict-durability transaction. */
  write<R>(command: Command<R>): Promise<Written<R>>;
  census(): Promise<Census>;
  /** This device's change counter in the database. */
  counter(): Promise<number>;
  close(): void;
}

/** The device's own database: its id, the profile list and the active profile. */
export interface DeviceState {
  readonly device: DeviceId;
  readonly profiles: readonly ProfileEntry[];
  readonly active: ProfileId | null;
  /** Whether the database was created by this start, so it held nothing before. */
  readonly fresh: boolean;
  /** Profile entries this version cannot read. */
  readonly held: number;
}

export interface DeviceStore {
  readonly device: DeviceId;
  readonly access: 'read-write' | 'read-only';
  state(): Promise<DeviceState>;
  /** Adds a profile to the list and, if asked, makes it the active one, in one transaction. */
  addProfile(entry: ProfileEntry, makeActive: boolean): Promise<void>;
  setActive(profile: ProfileId): Promise<void>;
  close(): void;
}

/** What opening a database found. Only `open` and `read-only` carry a store. */
export type Opening<S> =
  | { readonly status: 'open'; readonly store: S }
  | { readonly status: 'read-only'; readonly store: S; readonly layout: number }
  /** The database is not there. For a person listed on the device, the browser removed it. */
  | { readonly status: 'missing' }
  /** It is there, but something it must hold is missing or unreadable: start-up stops plainly. */
  | { readonly status: 'damaged'; readonly why: string }
  /** Laid out by an older version this one has no upgrade for; left exactly as it is. */
  | { readonly status: 'old-layout'; readonly layout: number }
  /** Another tab holds an old connection open, or the browser did not answer in time. */
  | { readonly status: 'blocked' }
  /** IndexedDB itself cannot be used here (a private window, a blocked site, an error). */
  | { readonly status: 'unavailable'; readonly why: string };

/** What repairing the startup mirror did. */
export type MirrorRepair = 'written' | 'kept' | 'held-newer' | 'unavailable';

/** Whether the browser keeps this site's data until the person clears it (`navigator.storage.persist()`). */
export type PersistenceState = 'granted' | 'refused' | 'unsupported' | 'not-asked';

/** Everything the app needs from storage, implemented by `data/` and handed over by the composition root. */
export interface StoragePort {
  openDevice(): Promise<Opening<DeviceStore>>;
  openPerson(profile: ProfileId, device: DeviceId): Promise<Opening<PersonStore>>;
  /** Creates a person's database with its settings, in its one upgrade transaction; refuses one that exists. */
  createPerson(profile: ProfileId, device: DeviceId, settings: SettingValues): Promise<PersonStore>;
  readHealth(): LocalReading<StorageHealthMarker>;
  /** Writes the mirror from the truth when it differs; a newer version's mirror is left untouched. */
  repairMirror(mirror: StartupMirror): MirrorRepair;
  readDeviceOnly(): LocalReading<DeviceOnly>;
  /** Asks for persistent storage once per device, and remembers the answer. */
  ensurePersistence(now: IsoInstant): Promise<PersistenceState>;
  /** Listens for other tabs' changes; returns a function that stops listening. */
  onNotice(listener: (notice: ChangeNotice) => void): () => void;
}
