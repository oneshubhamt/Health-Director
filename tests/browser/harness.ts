/**
 * The page the browser journeys drive (BUILD §3: "the real app in a browser"). It runs the real data
 * layer and commands over Chromium's own IndexedDB, Web Locks and BroadcastChannel. It is built beside
 * the app and served from the same origin, so it shares the app's storage. Every call takes and returns
 * plain data; the journeys, in Node, decide what is right.
 *
 * A command is given as a list of steps, since a function cannot cross into the page.
 */

import { DATABASES, STORES } from '../../contracts/canonical-identities.ts';
import { ErrorLog } from '../../source/app/diagnostics.ts';
import { createProfile } from '../../source/app/profiles.ts';
import { Session } from '../../source/app/session.ts';
import { browserEnvironment } from '../../source/data/environment.ts';
import { personDatabaseName } from '../../source/data/person-database.ts';
import { createStorage } from '../../source/data/storage.ts';
import type { Language, PresentationId, Theme } from '../../source/domain/choices.ts';
import { isProfileId, type ProfileId } from '../../source/domain/profile-id.ts';
import { StorageRefused, type Command, type DeviceStore, type PersonStore, type RefusalReason, type WriteTx, type Written } from '../../source/domain/store.ts';
import { timeZoneOf } from '../../source/domain/time.ts';
import { NOTE, TEST_KINDS } from '../fixtures/kinds.ts';

/** One step of a command. */
export type Step =
  /** Adds a note. */
  | { readonly op: 'add'; readonly text: string }
  /** Replaces a note, as it was when read (perhaps in another tab, perhaps since changed), with new text. */
  | { readonly op: 'replace'; readonly seen: unknown; readonly text: string }
  /** Reads a note by its id. */
  | { readonly op: 'get'; readonly id: string }
  /** Sets the theme. */
  | { readonly op: 'theme'; readonly theme: Theme }
  /** Waits on a timer: on anything but the command's own transaction. */
  | { readonly op: 'wait' }
  /** Fails part-way. */
  | { readonly op: 'throw' };

/** What running a command came to. */
export type Outcome =
  | { readonly status: 'written'; readonly changes: number; readonly counter: number | null }
  | { readonly status: 'refused'; readonly reason: RefusalReason }
  | { readonly status: 'failed'; readonly name: string };

export interface NewPerson {
  readonly name: string;
  readonly lang: Language;
  readonly presentation: PresentationId;
  readonly theme: Theme;
  readonly scale: number;
}

/** A note as stored, and as the journeys hand it back in a `replace` step. */
export interface NoteSeen {
  readonly id: string;
  readonly text: string;
}

export interface Notes {
  readonly entries: readonly NoteSeen[];
  readonly held: number;
}

export interface Harness {
  /** Makes a person as the app does: their database, their line in the device's list (active), the mirror. */
  makePerson(person: NewPerson): Promise<string>;
  /** Runs one command through the person's session, which keeps it for undo. */
  run(profile: string, steps: readonly Step[]): Promise<Outcome>;
  /** Undoes the session's last command. */
  undo(profile: string): Promise<Outcome>;
  /** Opens the person's database afresh, and tries one command on it. */
  runFresh(profile: string, steps: readonly Step[]): Promise<{ readonly opening: string; readonly outcome: Outcome | null }>;
  /** Many commands at once, each adding one note, to race against another tab. */
  addMany(profile: string, prefix: string, count: number): Promise<readonly Outcome[]>;
  notes(profile: string): Promise<Notes>;
  /** The note as stored, whole, to hand back in a `replace` step. */
  seen(profile: string, id: string): Promise<unknown>;
  counter(profile: string): Promise<number>;
  /** The person's settings as stored, by key. */
  settings(profile: string): Promise<Readonly<Record<string, unknown>>>;
  /** Every value in the given stores of the person's database, as text. */
  snapshot(profile: string, stores: readonly string[]): Promise<string>;
  /** Puts values straight into a store, as a newer version of the app would. */
  putRaw(profile: string, store: string, values: readonly unknown[]): Promise<void>;
  /** Lays the person's database out again at a newer version, as a newer app would. */
  raiseLayout(profile: string): Promise<number>;
  /** Closes every connection this page holds. */
  closeAll(): void;
  /** Takes away the device's active-profile marker, as no command does: several people, none chosen. */
  forgetActive(): Promise<void>;
  /** Deletes a person's database, as a browser clearing site data does, leaving the device's list. */
  removeDatabase(profile: string): Promise<void>;
}

declare global {
  interface Window {
    /** Only on the harness page; the journeys wait for it before calling it. */
    readonly harness: Harness;
  }
}

const environment = browserEnvironment();
const storage = createStorage(environment, TEST_KINDS);
let device: DeviceStore | null = null;
const sessions = new Map<ProfileId, { readonly person: PersonStore; readonly session: Session }>();

function profileOf(text: string): ProfileId {
  if (!isProfileId(text)) throw new Error('That is not a profile id.');
  return text;
}

async function deviceStore(): Promise<DeviceStore> {
  if (device !== null) return device;
  const opening = await storage.openDevice();
  if (opening.status !== 'open') throw new Error(`The device's database is ${opening.status}.`);
  device = opening.store;
  return device;
}

async function sessionFor(text: string): Promise<{ readonly person: PersonStore; readonly session: Session }> {
  const profile = profileOf(text);
  const known = sessions.get(profile);
  if (known !== undefined) return known;
  const store = await deviceStore();
  const entry = (await store.state()).profiles.find((listed) => listed.id === profile);
  if (entry === undefined) throw new Error('That person is not on this device.');
  const opening = await storage.openPerson(profile, store.device);
  if (opening.status !== 'open') throw new Error(`The person's database is ${opening.status}.`);
  const opened = {
    person: opening.store,
    session: new Session({ storage, person: opening.store, profile: entry, now: () => environment.now(), errors: new ErrorLog() }),
  };
  sessions.set(profile, opened);
  return opened;
}

async function perform(tx: WriteTx, step: Step): Promise<void> {
  switch (step.op) {
    case 'add': {
      tx.create(NOTE, { text: step.text });
      return;
    }
    case 'replace': {
      const seen = NOTE.entry.decode(step.seen, 'seen');
      if (!seen.ok) throw new Error(`${seen.problem.path} ${seen.problem.says}`);
      await tx.replace(NOTE, seen.value, { text: step.text });
      return;
    }
    case 'get': {
      await tx.get(NOTE, step.id);
      return;
    }
    case 'theme': {
      await tx.setSetting('theme', step.theme, await tx.setting('theme'));
      return;
    }
    case 'wait': {
      await new Promise((resolve) => {
        setTimeout(resolve, 20);
      });
      return;
    }
    case 'throw': {
      throw new Error('The command stopped part-way.');
    }
  }
}

function commandOf(steps: readonly Step[]): Command<null> {
  return {
    name: 'journey',
    run: async (tx) => {
      for (const step of steps) await perform(tx, step);
      return null;
    },
  };
}

async function outcomeOf(work: () => Promise<Written<unknown>>): Promise<Outcome> {
  try {
    const written = await work();
    return { status: 'written', changes: written.changes.length, counter: written.counter };
  } catch (error) {
    if (error instanceof StorageRefused) return { status: 'refused', reason: error.reason };
    return { status: 'failed', name: error instanceof Error ? error.name : typeof error };
  }
}

function done(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => {
      resolve();
    });
    transaction.addEventListener('abort', () => {
      reject(transaction.error ?? new Error('The transaction was aborted.'));
    });
  });
}

function rawOpen(name: string, version?: number, upgrade?: (database: IDBDatabase) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? indexedDB.open(name) : indexedDB.open(name, version);
    request.addEventListener('upgradeneeded', () => {
      upgrade?.(request.result);
    });
    request.addEventListener('success', () => {
      resolve(request.result);
    });
    request.addEventListener('error', () => {
      reject(request.error ?? new Error('The database did not open.'));
    });
  });
}

async function rawAll(profile: string, store: string): Promise<unknown> {
  const database = await rawOpen(personDatabaseName(profileOf(profile)));
  try {
    const transaction = database.transaction(store, 'readonly');
    const request = transaction.objectStore(store).getAll();
    await done(transaction);
    const values: unknown = request.result;
    return values;
  } finally {
    database.close();
  }
}

const harness: Harness = {
  async makePerson(person) {
    const made = await createProfile(
      storage,
      await deviceStore(),
      { ...person, timeZone: timeZoneOf('Asia/Kolkata') },
      environment.now(),
      (bytes) => environment.randomHex(bytes),
    );
    made.person.close();
    return made.profile.id;
  },

  async run(profile, steps) {
    const { session } = await sessionFor(profile);
    return outcomeOf(async () => session.run('journey', commandOf(steps)));
  },

  async undo(profile) {
    const { person, session } = await sessionFor(profile);
    return outcomeOf(async () => {
      if (!(await session.undoLast())) throw new Error('There was nothing to undo.');
      return { result: null, changes: [], counter: await person.counter() };
    });
  },

  async runFresh(profile, steps) {
    const store = await deviceStore();
    const opening = await storage.openPerson(profileOf(profile), store.device);
    if (opening.status !== 'open' && opening.status !== 'read-only') return { opening: opening.status, outcome: null };
    try {
      return { opening: opening.status, outcome: await outcomeOf(async () => opening.store.write(commandOf(steps))) };
    } finally {
      opening.store.close();
    }
  },

  async addMany(profile, prefix, count) {
    const { person } = await sessionFor(profile);
    const writes = Array.from({ length: count }, async (_unused, at) => outcomeOf(async () => person.write(commandOf([{ op: 'add', text: `${prefix} ${String(at)}` }]))));
    return Promise.all(writes);
  },

  async notes(profile) {
    const { person } = await sessionFor(profile);
    const listing = await person.read(async (tx) => tx.list(NOTE));
    return { entries: listing.entries.map((entry) => ({ id: entry.id, text: entry.text })), held: listing.held };
  },

  async seen(profile, id) {
    const { person } = await sessionFor(profile);
    return person.read(async (tx) => tx.get(NOTE, id));
  },

  async counter(profile) {
    const { person } = await sessionFor(profile);
    return person.counter();
  },

  async settings(profile) {
    const { person } = await sessionFor(profile);
    const snapshot = await person.read(async (tx) => tx.settings());
    return Object.fromEntries(snapshot.entries.map((entry) => [entry.id, entry.value]));
  },

  async snapshot(profile, stores) {
    const contents = await Promise.all(stores.map(async (store) => [store, await rawAll(profile, store)] as const));
    return JSON.stringify(contents);
  },

  async putRaw(profile, store, values) {
    const database = await rawOpen(personDatabaseName(profileOf(profile)));
    try {
      const transaction = database.transaction(store, 'readwrite');
      for (const value of values) transaction.objectStore(store).put(value);
      await done(transaction);
    } finally {
      database.close();
    }
  },

  async raiseLayout(profile) {
    harness.closeAll();
    const name = personDatabaseName(profileOf(profile));
    const current = await rawOpen(name);
    const next = current.version + 1;
    current.close();
    const raised = await rawOpen(name, next, (database) => {
      database.createObjectStore('future', { keyPath: 'id' });
    });
    raised.close();
    return next;
  },

  closeAll() {
    for (const { person } of sessions.values()) person.close();
    sessions.clear();
    device?.close();
    device = null;
  },

  async forgetActive() {
    harness.closeAll();
    const database = await rawOpen(DATABASES.device.name);
    try {
      const transaction = database.transaction(STORES.device, 'readwrite');
      transaction.objectStore(STORES.device).delete('active');
      await done(transaction);
    } finally {
      database.close();
    }
  },

  async removeDatabase(profile) {
    harness.closeAll();
    const request = indexedDB.deleteDatabase(personDatabaseName(profileOf(profile)));
    await new Promise<void>((resolve, reject) => {
      request.addEventListener('success', () => {
        resolve();
      });
      request.addEventListener('error', () => {
        reject(request.error ?? new Error('The database was not deleted.'));
      });
    });
  },
};

Reflect.set(window, 'harness', harness);
