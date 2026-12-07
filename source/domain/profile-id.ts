/**
 * Profile ids (PLAN §5). An id says whose data something is, never changes with the person's name,
 * and doubles as their storage scope (DATA §2). Its spelling is a canonical identity, kept in
 * `contracts/canonical-identities.ts`; this module gives it a type, so a string that has not been
 * checked cannot be used as one.
 */

import { PROFILE_ID_PATTERN } from '../../contracts/canonical-identities.ts';

declare const PROFILE_ID: unique symbol;

/** A string checked to be a profile id. Only `isProfileId` makes one. */
export type ProfileId = string & { readonly [PROFILE_ID]: true };

export function isProfileId(value: unknown): value is ProfileId {
  return typeof value === 'string' && PROFILE_ID_PATTERN.test(value);
}
