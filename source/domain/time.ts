/**
 * Dates and times as they are stored: plain text in one exact form, checked with Temporal (owner,
 * 7 Dec 2026: the app uses Temporal for every date and time).
 *
 * - A day is `YYYY-MM-DD`, a real calendar date (`2026-02-29` is refused).
 * - A moment is a UTC instant to the millisecond, `2026-12-07T10:15:30.123Z`.
 * - A time zone is an IANA name as Temporal spells it (`Asia/Kolkata`), or a fixed offset.
 *
 * Temporal objects themselves are never stored: IndexedDB cannot keep them, and text has one form
 * that sorts and reads the same everywhere. Each form has a type that only its check produces.
 * Nothing here reads the clock: a moment is always passed in (rule 1).
 */

import { guarded } from './codec.ts';

declare const ISO_DAY: unique symbol;
declare const ISO_INSTANT: unique symbol;
declare const TIME_ZONE: unique symbol;

/** A calendar day, `YYYY-MM-DD`. */
export type IsoDay = string & { readonly [ISO_DAY]: true };
/** A moment, `YYYY-MM-DDTHH:MM:SS.mmmZ` in UTC. */
export type IsoInstant = string & { readonly [ISO_INSTANT]: true };
/** A time zone, as Temporal names it. */
export type TimeZoneId = string & { readonly [TIME_ZONE]: true };

const DAY_FORM = /^\d{4}-\d{2}-\d{2}$/u;
const INSTANT_FORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const TIME_ZONE_MAX_CHARS = 64;

/** Whether `value` is a real calendar day in its one stored form. */
export function isIsoDay(value: unknown): value is IsoDay {
  if (typeof value !== 'string' || !DAY_FORM.test(value)) return false;
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' }).toString() === value;
  } catch {
    return false;
  }
}

/** Whether `value` is a moment in its one stored form. */
export function isIsoInstant(value: unknown): value is IsoInstant {
  if (typeof value !== 'string' || !INSTANT_FORM.test(value)) return false;
  try {
    return Temporal.Instant.from(value).toString({ smallestUnit: 'millisecond' }) === value;
  } catch {
    return false;
  }
}

/** Whether `value` is a time zone Temporal knows, spelt exactly as Temporal spells it. */
export function isTimeZoneId(value: unknown): value is TimeZoneId {
  if (typeof value !== 'string' || value.length === 0 || value.length > TIME_ZONE_MAX_CHARS) return false;
  try {
    return Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(value).timeZoneId === value;
  } catch {
    return false;
  }
}

/** The stored form of a moment. */
export function instantText(instant: Temporal.Instant): IsoInstant {
  const formatted = instant.toString({ smallestUnit: 'millisecond' });
  if (!isIsoInstant(formatted)) throw new RangeError('A moment outside the years 0000–9999 cannot be stored.');
  return formatted;
}

/** The stored form of a day. */
export function dayText(date: Temporal.PlainDate): IsoDay {
  const formatted = date.toString({ calendarName: 'never' });
  if (!isIsoDay(formatted)) throw new RangeError('A day outside the years 0000–9999 cannot be stored.');
  return formatted;
}

/** The time zone a stored name stands for. */
export function timeZoneOf(zone: string): TimeZoneId {
  if (!isTimeZoneId(zone)) throw new RangeError('That is not a time zone Temporal knows.');
  return zone;
}

export const ISO_DAY_CODEC = guarded(isIsoDay, 'is not a calendar day (YYYY-MM-DD)');
export const ISO_INSTANT_CODEC = guarded(isIsoInstant, 'is not a moment (YYYY-MM-DDTHH:MM:SS.mmmZ)');
export const TIME_ZONE_CODEC = guarded(isTimeZoneId, 'is not a time zone');
