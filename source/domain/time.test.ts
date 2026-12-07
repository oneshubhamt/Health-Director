import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayText, instantText, isIsoDay, isIsoInstant, isTimeZoneId, timeZoneOf } from './time.ts';

describe('stored dates and times', () => {
  it('accept a real calendar day in its one form, and nothing else', () => {
    for (const day of ['2026-12-07', '2028-02-29', '0001-01-01']) assert.ok(isIsoDay(day), day);
    for (const day of ['2026-02-29', '2026-13-01', '2026-12-7', '20261207', '2026-12-07T00:00', '+002026-12-07', ' 2026-12-07', 20261207]) {
      assert.ok(!isIsoDay(day), String(day));
    }
  });

  it('accept a UTC moment to the millisecond in its one form, and nothing else', () => {
    assert.ok(isIsoInstant('2026-12-07T05:30:00.000Z'));
    for (const moment of ['2026-12-07T05:30:00Z', '2026-12-07T05:30:00.000+05:30', '2026-12-07T25:30:00.000Z', '2026-12-07T05:30:00.0000Z', 0]) {
      assert.ok(!isIsoInstant(moment), String(moment));
    }
  });

  it('round-trip through Temporal: text, value, the same text', () => {
    const instant = Temporal.Instant.from('2026-12-07T23:59:59.999Z');
    assert.equal(instantText(instant), '2026-12-07T23:59:59.999Z');
    assert.ok(Temporal.Instant.from(instantText(instant)).equals(instant));
    assert.equal(instantText(Temporal.Instant.from('2026-12-07T05:30:00Z')), '2026-12-07T05:30:00.000Z');
    const day = Temporal.PlainDate.from('2026-12-07');
    assert.equal(dayText(day), '2026-12-07');
    assert.ok(Temporal.PlainDate.from(dayText(day)).equals(day));
  });

  it('accept time zones Temporal knows, spelt as Temporal spells them', () => {
    for (const zone of ['Asia/Kolkata', 'UTC', 'America/New_York', '+05:30']) assert.ok(isTimeZoneId(zone), zone);
    for (const zone of ['asia/kolkata', 'Mars/Olympus', '', '2026-12-07T00:00+05:30[Asia/Kolkata]', 'Asia/Kolkata '.repeat(10)]) {
      assert.ok(!isTimeZoneId(zone), zone);
    }
    assert.equal(timeZoneOf('Asia/Kolkata'), 'Asia/Kolkata');
    assert.throws(() => timeZoneOf('Mars/Olympus'), RangeError);
  });
});
