/**
 * Making a profile (PLAN §5): its id (`prof_<name>_<time>_<random>`), its own database created whole
 * with its settings, then its line in the device's profile list, made active, and the mirror written
 * from the truth. The database comes first: if adding the line fails, an unlisted database is left,
 * which the device list does not show and nothing reads; never a listed person with no database.
 */

import { clampScale } from '../core/first-paint.ts';
import type { Language, PresentationId, Theme } from '../domain/choices.ts';
import { PROFILE_FORMAT, PROFILE_NAME_CODEC, type ProfileEntry } from '../domain/profile.ts';
import { makeProfileId } from '../domain/profile-id.ts';
import type { SettingValues } from '../domain/settings.ts';
import { StorageRefused, type DeviceStore, type MirrorRepair, type PersonStore, type StoragePort } from '../domain/store.ts';
import { instantText, type TimeZoneId } from '../domain/time.ts';
import { mirrorFrom } from './mirror.ts';

export interface NewProfile {
  readonly name: string;
  readonly lang: Language;
  readonly presentation: PresentationId;
  /** The device's time zone, which the day runs in (PLAN §9). */
  readonly timeZone: TimeZoneId;
  readonly theme?: Theme;
  readonly scale?: number;
}

export interface MadeProfile {
  readonly profile: ProfileEntry;
  readonly person: PersonStore;
  readonly mirror: MirrorRepair;
}

export async function createProfile(
  storage: StoragePort,
  device: DeviceStore,
  input: NewProfile,
  made: Temporal.Instant,
  random: (bytes: number) => string,
): Promise<MadeProfile> {
  const name = PROFILE_NAME_CODEC.decode(input.name, 'name');
  if (!name.ok) throw new StorageRefused('invalid', `${name.problem.path} ${name.problem.says}`);
  const id = makeProfileId(name.value, made, random(4));
  const settings: SettingValues = {
    theme: input.theme ?? 'auto',
    lang: input.lang,
    scale: clampScale(input.scale ?? 1),
    presentation: input.presentation,
    timeZone: input.timeZone,
  };
  const person = await storage.createPerson(id, device.device, settings);
  const profile: ProfileEntry = { id, kind: 'profile', v: PROFILE_FORMAT.current, at: instantText(made), name: name.value };
  await device.addProfile(profile, true);
  return { profile, person, mirror: storage.repairMirror(mirrorFrom(settings, id)) };
}
