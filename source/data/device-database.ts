/**
 * The device's own database, `swasthos` (DATA §2): the profile list, the active profile and the device
 * id. It is created at the first start, with its stores and this installation's device id in the same
 * upgrade transaction; afterwards a missing device id means the database is damaged.
 */

import { DATABASES, LOCKS, STORES } from '../../contracts/canonical-identities.ts';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { describeDevice, makeDeviceId, type DeviceId } from '../domain/device-id.ts';
import { readActiveMarker, readDeviceMarker, type ActiveMarker, type DeviceMarker } from '../domain/markers.ts';
import { PROFILE_CODEC, readProfile, type ProfileEntry } from '../domain/profile.ts';
import type { ProfileId } from '../domain/profile-id.ts';
import { StorageRefused, type DeviceState, type DeviceStore, type Opening } from '../domain/store.ts';
import { instantText } from '../domain/time.ts';
import type { StorageEnvironment } from './environment.ts';
import {
  abortQuietly,
  createStores,
  hasLayout,
  openDatabase,
  readAll,
  readOne,
  transactionDone,
  withLock,
  type StoreName,
} from './idb.ts';
import type { Notices } from './notices.ts';

const DEVICE_STORES: readonly StoreName[] = DATABASES.device.stores;
const LAYOUT = FORMAT_LEDGER.layouts.device;

class IdbDeviceStore implements DeviceStore {
  readonly device: DeviceId;
  readonly access: 'read-write' | 'read-only';
  private readonly database: IDBDatabase;
  private readonly environment: StorageEnvironment;
  private readonly notices: Notices;
  private readonly fresh: boolean;
  private closed = false;

  constructor(options: {
    readonly database: IDBDatabase;
    readonly device: DeviceId;
    readonly access: 'read-write' | 'read-only';
    readonly fresh: boolean;
    readonly environment: StorageEnvironment;
    readonly notices: Notices;
  }) {
    this.database = options.database;
    this.device = options.device;
    this.access = options.access;
    this.fresh = options.fresh;
    this.environment = options.environment;
    this.notices = options.notices;
    // Another tab is upgrading the database: let it, and stop using this connection.
    this.database.addEventListener('versionchange', () => {
      this.close();
    });
  }

  async state(): Promise<DeviceState> {
    this.assertOpen();
    const transaction = this.database.transaction([STORES.profiles, STORES.device], 'readonly');
    const [rawProfiles, rawActive] = await Promise.all([
      readAll(transaction.objectStore(STORES.profiles)),
      readOne(transaction.objectStore(STORES.device), 'active'),
    ]);
    const profiles: ProfileEntry[] = [];
    let held = 0;
    for (const raw of rawProfiles) {
      const reading = readProfile(raw);
      if (reading.status === 'read') profiles.push(reading.entry);
      else held += 1;
    }
    // An active marker that cannot be read names no profile: nothing is guessed from it.
    const active = rawActive === undefined ? null : readActiveMarker(rawActive);
    const activeProfile =
      active?.status === 'read' && profiles.some((profile) => profile.id === active.entry.profile)
        ? active.entry.profile
        : null;
    return { device: this.device, profiles, active: activeProfile, fresh: this.fresh, held };
  }

  async addProfile(entry: ProfileEntry, makeActive: boolean): Promise<void> {
    const checked = PROFILE_CODEC.decode(entry, 'profile');
    if (!checked.ok) throw new StorageRefused('invalid', `${checked.problem.path} ${checked.problem.says}`);
    await this.write((transaction) => {
      transaction.objectStore(STORES.profiles).add(checked.value);
      if (makeActive) transaction.objectStore(STORES.device).put(this.activeMarker(entry.id));
    });
  }

  async setActive(profile: ProfileId): Promise<void> {
    await this.write((transaction) => {
      const store = transaction.objectStore(STORES.profiles);
      const request = store.get(profile);
      request.addEventListener('success', () => {
        if (request.result === undefined) {
          abortQuietly(transaction);
          return;
        }
        transaction.objectStore(STORES.device).put(this.activeMarker(profile));
      });
    });
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.database.close();
  }

  private activeMarker(profile: ProfileId): ActiveMarker {
    return { key: 'active', v: FORMAT_LEDGER.markers.active.current, profile, at: instantText(this.environment.now()) };
  }

  private assertOpen(): void {
    if (this.closed) throw new Error('The device database was closed, because another tab is upgrading it. Reload the page.');
  }

  private async write(work: (transaction: IDBTransaction) => void): Promise<void> {
    if (this.access === 'read-only') {
      throw new StorageRefused('read-only', 'The device database was written by a newer version of the app.');
    }
    this.assertOpen();
    await withLock(this.environment, LOCKS.device, async () => {
      const transaction = this.database.transaction([STORES.profiles, STORES.device], 'readwrite', { durability: 'strict' });
      const done = transactionDone(transaction);
      void done.catch(() => undefined);
      try {
        work(transaction);
      } catch (error) {
        abortQuietly(transaction);
        await done.catch(() => undefined);
        throw error;
      }
      await done;
    });
    this.notices.post({ v: FORMAT_LEDGER.changeNotice.current, database: 'device' });
  }
}

async function readMarker(database: IDBDatabase): Promise<DeviceMarker | null> {
  const transaction = database.transaction(STORES.device, 'readonly');
  const reading = readDeviceMarker(await readOne(transaction.objectStore(STORES.device), 'device'));
  return reading.status === 'read' ? reading.entry : null;
}

/**
 * Opens the device database, creating it (with this installation's device id) at the first start. A
 * database laid out by a newer version is opened as it is and only read.
 */
export async function openDeviceDatabase(environment: StorageEnvironment, notices: Notices): Promise<Opening<DeviceStore>> {
  const name = DATABASES.device.name;
  let outcome = await openDatabase(environment, name, LAYOUT.current, (database, transaction, from) => {
    if (from !== 0) return 'refuse';
    createStores(database, DEVICE_STORES);
    const now = environment.now();
    const marker: DeviceMarker = {
      key: 'device',
      v: FORMAT_LEDGER.markers.device.current,
      id: makeDeviceId(describeDevice(environment.self), now, environment.randomHex(4)),
      at: instantText(now),
    };
    transaction.objectStore(STORES.device).add(marker);
    return 'create';
  });
  let access: 'read-write' | 'read-only' = 'read-write';
  if (outcome.status === 'newer') {
    access = 'read-only';
    outcome = await openDatabase(environment, name, undefined, () => 'refuse');
  }

  switch (outcome.status) {
    case 'opened':
      break;
    case 'refused':
      return outcome.from === 0 ? { status: 'missing' } : { status: 'old-layout', layout: outcome.from };
    case 'newer':
    case 'timeout':
    case 'blocked':
      return { status: 'blocked' };
    case 'error':
      return { status: 'unavailable', why: outcome.why };
  }

  const { database, created } = outcome;
  if (!hasLayout(database, DEVICE_STORES)) {
    database.close();
    return { status: 'damaged', why: 'The device database is missing a store or an index.' };
  }
  const marker = await readMarker(database);
  if (marker === null) {
    database.close();
    return { status: 'damaged', why: "The device database has lost this device's id." };
  }
  const store = new IdbDeviceStore({ database, device: marker.id, access, fresh: created, environment, notices });
  return access === 'read-only' ? { status: 'read-only', store, layout: database.version } : { status: 'open', store };
}
