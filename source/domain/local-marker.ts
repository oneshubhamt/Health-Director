/**
 * Reading the small JSON values kept in localStorage beside the startup mirror: the storage-health
 * marker and the device-only choices (DATA §2). Like the mirror, each is used whole or not at all; one
 * written by a newer version is held, not changed.
 */

import type { FormatEntry } from '../../contracts/format-ledger.ts';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { isPlainObject, type Codec } from './codec.ts';

export type LocalReading<T> =
  | { readonly status: 'absent' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'unreadable'; readonly why: string }
  | { readonly status: 'newer'; readonly v: number }
  | { readonly status: 'read'; readonly value: T };

/** Decodes a marker's stored text; `null` means nothing is stored. */
export function decodeLocalMarker<T>(raw: string | null, format: FormatEntry, codec: Codec<T>, name: string): LocalReading<T> {
  if (raw === null) return { status: 'absent' };
  if (raw.length > PRODUCTION_LIMITS.localMarkerMaxChars) return { status: 'unreadable', why: 'too long' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 'unreadable', why: 'not JSON' };
  }
  if (!isPlainObject(parsed)) return { status: 'unreadable', why: 'not an object' };
  const v = parsed['v'];
  if (typeof v !== 'number' || !Number.isSafeInteger(v)) return { status: 'unreadable', why: 'no format number' };
  if (v > format.current) return { status: 'newer', v };
  if (!format.readable.includes(v)) return { status: 'unreadable', why: 'unknown format' };
  const decoded = codec.decode(parsed, name);
  if (!decoded.ok) return { status: 'unreadable', why: `${decoded.problem.path} ${decoded.problem.says}` };
  return { status: 'read', value: decoded.value };
}
