/**
 * Profile ids (PLAN §5). An id says whose data something is, never changes with the person's name,
 * and doubles as their storage scope (DATA §2). Its spelling is a canonical identity, kept in
 * `contracts/canonical-identities.ts`; this module gives it a type, so a string that has not been
 * checked cannot be used as one.
 */

import { PROFILE_ID_PATTERN } from '../../contracts/canonical-identities.ts';
import { guarded } from './codec.ts';

declare const PROFILE_ID: unique symbol;

/** A string checked to be a profile id. Only `isProfileId` makes one. */
export type ProfileId = string & { readonly [PROFILE_ID]: true };

export function isProfileId(value: unknown): value is ProfileId {
  return typeof value === 'string' && PROFILE_ID_PATTERN.test(value);
}

const PROFILE_NAME_PART_MAX = 24;

/**
 * Makes a profile id from a display name, the moment it is made and eight random hex digits (Study
 * Director's form). The name part keeps only plain letters and digits, so a name in Devanagari gives
 * `profile`; the id never changes when the name does (PLAN §5).
 */
export function makeProfileId(name: string, made: Temporal.Instant, random: string): ProfileId {
  const part =
    name
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, '')
      .slice(0, PROFILE_NAME_PART_MAX) || 'profile';
  const id = `prof_${part}_${made.epochMilliseconds.toString(36)}_${random}`;
  if (!isProfileId(id)) throw new RangeError('A profile id needs a moment after 1970 and eight lowercase hex digits.');
  return id;
}

export const PROFILE_ID_CODEC = guarded(isProfileId, 'is not a profile id');
