/**
 * The device's list of profiles (PLAN §5): one entry per person whose data lives on this device, in
 * the device database's `profiles` store. The list belongs to the device, not to anyone's library, so
 * its entries carry no version vector; the person's data and settings live in their own database.
 */

import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { characterCount, guarded, literal, object } from './codec.ts';
import { readEntry, type Reading } from './kinds.ts';
import { PROFILE_ID_CODEC, type ProfileId } from './profile-id.ts';
import { ISO_INSTANT_CODEC, type IsoInstant } from './time.ts';

export const PROFILE_FORMAT = FORMAT_LEDGER.kinds.profile;

/** A name as the person or their family wrote it: no space at either end, no control characters. */
export function isProfileName(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() !== value) return false;
  const length = characterCount(value);
  return length >= 1 && length <= PRODUCTION_LIMITS.profileNameMaxChars && !/\p{Cc}/u.test(value);
}

export const PROFILE_NAME_CODEC = guarded(
  isProfileName,
  `is not a name of 1 to ${String(PRODUCTION_LIMITS.profileNameMaxChars)} characters`,
);

export interface ProfileEntry {
  readonly id: ProfileId;
  readonly kind: 'profile';
  readonly v: typeof PROFILE_FORMAT.current;
  /** When the entry last changed. */
  readonly at: IsoInstant;
  readonly name: string;
}

export const PROFILE_CODEC = object({
  id: PROFILE_ID_CODEC,
  kind: literal('profile'),
  v: literal(PROFILE_FORMAT.current),
  at: ISO_INSTANT_CODEC,
  name: PROFILE_NAME_CODEC,
});

export function readProfile(raw: unknown): Reading<ProfileEntry> {
  return readEntry(PROFILE_FORMAT, PROFILE_CODEC, raw, 'profile');
}
