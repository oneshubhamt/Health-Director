/**
 * What one tab tells the app's other tabs after a committed write, over `BroadcastChannel` (DATA §2).
 * It says only where something changed, never what: the other tab reads the database again. A message
 * from elsewhere is checked like stored data, and one this version cannot read is ignored.
 */

import { STORES } from '../../contracts/canonical-identities.ts';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { fail, isPlainObject, list, literal, object, oneOf, wholeNumber, type Codec } from './codec.ts';
import { PROFILE_ID_CODEC, type ProfileId } from './profile-id.ts';

export const CHANGE_NOTICE_FORMAT = FORMAT_LEDGER.changeNotice;

export const PERSON_STORES = [STORES.records, STORES.facts, STORES.settings] as const;
export type PersonStoreName = (typeof PERSON_STORES)[number];

export type ChangeNotice =
  | { readonly v: typeof CHANGE_NOTICE_FORMAT.current; readonly database: 'device' }
  | {
      readonly v: typeof CHANGE_NOTICE_FORMAT.current;
      readonly database: 'person';
      readonly profile: ProfileId;
      /** The writer's change counter after the write. */
      readonly counter: number;
      readonly stores: readonly PersonStoreName[];
    };

const DEVICE_NOTICE = object({ v: literal(CHANGE_NOTICE_FORMAT.current), database: literal('device') });
const PERSON_NOTICE = object({
  v: literal(CHANGE_NOTICE_FORMAT.current),
  database: literal('person'),
  profile: PROFILE_ID_CODEC,
  counter: wholeNumber(1, Number.MAX_SAFE_INTEGER),
  stores: list(oneOf(PERSON_STORES), PERSON_STORES.length),
});

export const CHANGE_NOTICE_CODEC: Codec<ChangeNotice> = {
  decode: (value, path) => {
    if (!isPlainObject(value)) return fail(path, 'is not an object');
    if (value['database'] === 'device') return DEVICE_NOTICE.decode(value, path);
    if (value['database'] === 'person') return PERSON_NOTICE.decode(value, path);
    return fail(`${path}.database`, 'is not device or person');
  },
};

/** The notice in a message, or `null` if the message is not one this version reads. */
export function readChangeNotice(message: unknown): ChangeNotice | null {
  const decoded = CHANGE_NOTICE_CODEC.decode(message, 'notice');
  return decoded.ok ? decoded.value : null;
}
