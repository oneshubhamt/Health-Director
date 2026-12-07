/**
 * Start-up (DATA §2; Study Director's fail-closed rule): the device's database says who is using the
 * app, and that person's database says how the app looks. The startup mirror is never read here: it
 * only gave the first paint, and it is rewritten from the truth once the truth is known.
 *
 * - Nothing on the device and nothing known before: the first run.
 * - Nothing on the device, or a person's database gone, while the storage-health marker says data
 *   existed: the browser cleared it, and start-up says so plainly rather than starting afresh.
 * - A database that is damaged, laid out by an older version, blocked or unreachable: start-up stops
 *   and says which, and changes nothing.
 */

import type { DeviceId } from '../domain/device-id.ts';
import type { ProfileEntry } from '../domain/profile.ts';
import { isProfileId, type ProfileId } from '../domain/profile-id.ts';
import { completeSettings, type SettingKey, type SettingValues } from '../domain/settings.ts';
import type { DeviceState, DeviceStore, MirrorRepair, Opening, PersonStore, StoragePort } from '../domain/store.ts';
import { mirrorFrom } from './mirror.ts';

/** Something start-up found that the person should be told, once, in plain words. */
export type StartNotice =
  /** This person's database was written by a newer version: it is read, never written. */
  | 'read-only'
  /** The device's database was written by a newer version. */
  | 'device-read-only'
  /** The database holds fewer saves than this device last made: the browser rolled it back. */
  | 'behind'
  /** Some settings are in a newer format, so they are held. */
  | 'settings-held'
  /** Some settings are missing, so the app cannot say how it should look. */
  | 'settings-incomplete';

export type StopReason = 'damaged' | 'old-layout' | 'blocked' | 'unavailable' | 'missing';

export type StartUp =
  | { readonly status: 'first-run'; readonly device: DeviceStore; readonly state: DeviceState }
  | {
      readonly status: 'ready';
      readonly device: DeviceStore;
      readonly person: PersonStore;
      readonly profile: ProfileEntry;
      /** The person's settings, or `null` if any is missing or held: nothing is guessed. */
      readonly settings: SettingValues | null;
      readonly held: readonly SettingKey[];
      readonly notices: readonly StartNotice[];
      /** What repairing the mirror did, or `null` when the settings could not say what it should hold. */
      readonly mirror: MirrorRepair | null;
    }
  /** Several profiles and none chosen: the "Who's using?" switcher's job (PLAN §14). */
  | { readonly status: 'choose'; readonly device: DeviceStore; readonly profiles: readonly ProfileEntry[] }
  /** The browser removed data that existed here. */
  | { readonly status: 'cleared'; readonly device: DeviceStore; readonly lost: readonly ProfileId[] }
  | { readonly status: 'stopped'; readonly where: 'device' | 'person'; readonly reason: StopReason; readonly detail: string };

/** An opening that carries no store: why the database could not be used. */
type Failed = Exclude<Opening<unknown>, { readonly store: unknown }>;

function detailOf(opening: Failed): string {
  if (opening.status === 'damaged' || opening.status === 'unavailable') return opening.why;
  if (opening.status === 'old-layout') return `layout ${String(opening.layout)}`;
  if (opening.status === 'blocked') return 'another tab or the browser holds the database';
  return 'the database is not there';
}

function stopped(where: 'device' | 'person', opening: Failed): StartUp {
  return { status: 'stopped', where, reason: opening.status, detail: detailOf(opening) };
}

/** The profiles the storage-health marker says had data saved on this device, and their counters. */
function savedBefore(storage: StoragePort): ReadonlyMap<ProfileId, number> {
  const reading = storage.readHealth();
  if (reading.status !== 'read') return new Map();
  const saved = new Map<ProfileId, number>();
  for (const [id, line] of Object.entries(reading.value.profiles)) {
    if (isProfileId(id)) saved.set(id, line.counter);
  }
  return saved;
}

async function openActive(
  storage: StoragePort,
  device: DeviceStore,
  deviceId: DeviceId,
  profile: ProfileEntry,
  saved: ReadonlyMap<ProfileId, number>,
  notices: StartNotice[],
): Promise<StartUp> {
  const opening = await storage.openPerson(profile.id, deviceId);
  if (opening.status === 'missing' && saved.has(profile.id)) {
    return { status: 'cleared', device, lost: [profile.id] };
  }
  if (opening.status !== 'open' && opening.status !== 'read-only') return stopped('person', opening);
  const person = opening.store;
  if (opening.status === 'read-only') notices.push('read-only');

  const lastSaved = saved.get(profile.id);
  if (lastSaved !== undefined && (await person.counter()) < lastSaved) notices.push('behind');

  const snapshot = await person.read((tx) => tx.settings());
  const settings = completeSettings(snapshot.entries);
  if (snapshot.held.length > 0) notices.push('settings-held');
  else if (settings === null) notices.push('settings-incomplete');
  const mirror = settings === null ? null : storage.repairMirror(mirrorFrom(settings, profile.id));
  return { status: 'ready', device, person, profile, settings, held: snapshot.held, notices, mirror };
}

export async function startUp(storage: StoragePort): Promise<StartUp> {
  const saved = savedBefore(storage);
  const deviceOpening = await storage.openDevice();
  if (deviceOpening.status !== 'open' && deviceOpening.status !== 'read-only') return stopped('device', deviceOpening);
  const device = deviceOpening.store;
  const notices: StartNotice[] = deviceOpening.status === 'read-only' ? ['device-read-only'] : [];
  const state = await device.state();

  if (state.profiles.length === 0) {
    if (saved.size > 0) return { status: 'cleared', device, lost: [...saved.keys()].sort() };
    return { status: 'first-run', device, state };
  }
  const [only] = state.profiles;
  const activeId = state.active ?? (state.profiles.length === 1 && only !== undefined ? only.id : null);
  const active = state.profiles.find((profile) => profile.id === activeId);
  if (active === undefined) return { status: 'choose', device, profiles: state.profiles };
  return openActive(storage, device, state.device, active, saved, notices);
}
