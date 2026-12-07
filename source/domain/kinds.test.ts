/**
 * The table of kinds (DATA §1): every kind's codec round-trips its entries, refuses each wrong field by
 * name, holds what this version cannot read, and declares its sync shape.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FORMAT_LEDGER } from '../../contracts/format-ledger.ts';
import { text } from './codec.ts';
import { makeDeviceId } from './device-id.ts';
import { stampRev } from './envelope.ts';
import { contentFingerprint, declareRecord, KINDS, readAnyEntry, readKind, type AnyKind } from './kinds.ts';
import { dayText, instantText } from './time.ts';
import { NOTE, TALLY, TEST_KINDS } from '../../tests/fixtures/kinds.ts';
import { Seeded } from '../../tests/fixtures/random.ts';

const AT = Temporal.Instant.from('2026-12-07T05:30:00Z');
const DEVICE = makeDeviceId({ type: 'iphone', browser: 'safari' }, AT, '3f9c2b1e');

function uuid(random: Seeded): string {
  const hex = (count: number): string => Array.from({ length: count }, () => random.int(0, 15).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${random.pick(['8', '9', 'a', 'b'])}${hex(3)}-${hex(12)}`;
}

function randomNote(random: Seeded): Record<string, unknown> {
  const note: Record<string, unknown> = {
    id: uuid(random),
    kind: 'test-note',
    v: 1,
    at: instantText(AT.add({ minutes: random.int(0, 100000) })),
    rev: stampRev(null, DEVICE, random.int(1, 999)),
    text: random.text(1, 40),
  };
  if (random.chance(0.5)) note['pinned'] = random.chance(0.5);
  return note;
}

function randomTally(random: Seeded): Record<string, unknown> {
  const at = AT.add({ minutes: random.int(0, 100000) });
  const tally: Record<string, unknown> = {
    id: uuid(random),
    kind: 'test-tally',
    v: 1,
    at: instantText(at),
    rev: stampRev(null, DEVICE, random.int(1, 999)),
    day: dayText(at.toZonedDateTimeISO('Asia/Kolkata').toPlainDate()),
    count: random.int(0, 1000),
  };
  if (random.chance(0.5)) tally['occ'] = `item:${String(tally['day'])}:breakfast`;
  return tally;
}

/** Read, write as JSON, read again: the same entry each time. */
function roundTrip(kind: AnyKind, raw: Record<string, unknown>): void {
  const first = readKind(kind, raw);
  assert.ok(first.status === 'read', JSON.stringify(raw));
  assert.deepEqual(first.entry, raw);
  const again = readKind(kind, JSON.parse(JSON.stringify(first.entry)));
  assert.ok(again.status === 'read');
  assert.deepEqual(again.entry, first.entry);
}

describe('the table of kinds', () => {
  it('ships with no kinds yet: each arrives with the package that stores it', () => {
    assert.deepEqual(KINDS, []);
    assert.ok(Object.keys(FORMAT_LEDGER.kinds).every((kind) => kind === 'profile' || kind === 'setting'));
  });

  it("round-trips every entry through its kind's codec and through JSON: read, write, read again", () => {
    const random = new Seeded(20261207);
    for (let round = 0; round < 300; round += 1) {
      roundTrip(NOTE, randomNote(random));
      roundTrip(TALLY, randomTally(random));
    }
  });

  it('refuses each wrong field by its path: whole or not at all', () => {
    const random = new Seeded(7);
    const note = randomNote(random);
    const cases: readonly (readonly [Record<string, unknown>, string])[] = [
      [{ ...note, id: 'not-a-uuid' }, 'test-note.id'],
      [{ ...note, at: '2026-12-07' }, 'test-note.at'],
      [{ ...note, rev: {} }, 'test-note.rev'],
      [{ ...note, text: '' }, 'test-note.text'],
      [{ ...note, pinned: 'yes' }, 'test-note.pinned'],
      [{ ...note, colour: 'red' }, 'test-note.colour'],
    ];
    for (const [raw, path] of cases) {
      const reading = readKind(NOTE, raw);
      assert.ok(reading.status === 'held');
      assert.equal(reading.held.why, 'unreadable');
      assert.equal(reading.held.problem?.path, path);
    }
    const { day: _day, ...noDay } = randomTally(random);
    const reading = readKind(TALLY, noDay);
    assert.ok(reading.status === 'held');
    assert.equal(reading.held.problem?.path, 'test-tally.day');
  });

  it('holds what this version cannot read: a newer format, an unknown kind, a format with no reader', () => {
    const random = new Seeded(11);
    const newer = readKind(NOTE, { ...randomNote(random), v: 2, shape: 'new' });
    assert.ok(newer.status === 'held' && newer.held.why === 'newer-format' && newer.held.v === 2);
    const unknown = readAnyEntry(TEST_KINDS, 'records', { ...randomNote(random), kind: 'test-future' });
    assert.ok(unknown.status === 'held' && unknown.held.why === 'unknown-kind' && unknown.held.kind === 'test-future');
    const wrongStore = readAnyEntry(TEST_KINDS, 'facts', randomNote(random));
    assert.ok(wrongStore.status === 'held' && wrongStore.held.why === 'unknown-kind');
    const older = readKind(NOTE, { ...randomNote(random), v: 0 });
    assert.ok(older.status === 'held' && older.held.why === 'unreadable');
  });

  it('refuses a kind whose fields would take an envelope name, or whose name is not plain', () => {
    const format = { current: 1, readable: [1] };
    const sync = NOTE.sync;
    for (const field of ['id', 'kind', 'v', 'at', 'rev', 'day']) {
      assert.throws(() => declareRecord({ kind: 'bad', format, sync, fields: { [field]: text(1, 2) } }), /envelope/u, field);
    }
    for (const kind of ['Bad', '', 'has space', 'x'.repeat(40)]) {
      assert.throws(() => declareRecord({ kind, format, sync, fields: {} }), /not a kind name/u, kind);
    }
  });

  it("checks what a command gives: a record's fields; a fact's fields with its moment and day", () => {
    assert.ok(NOTE.content.decode({ text: 'x' }, 'note').ok);
    assert.ok(!NOTE.content.decode({ text: 'x', at: instantText(AT) }, 'note').ok, 'a record is stamped, not told, when it changed');
    assert.ok(TALLY.content.decode({ count: 1, at: instantText(AT), day: '2026-12-07' }, 'tally').ok);
    assert.ok(!TALLY.content.decode({ count: 1, at: instantText(AT) }, 'tally').ok);
  });

  it('declares the sync shape of every kind, with facts sharded by month', () => {
    const kinds: readonly AnyKind[] = TEST_KINDS;
    for (const kind of kinds) {
      assert.equal(kind.sync.key, 'id');
      if (kind.store === 'facts') {
        assert.equal(kind.sync.shard, 'month', kind.kind);
        assert.equal(kind.sync.fingerprint, 'fields-and-time', kind.kind);
      }
    }
  });

  it('fingerprints content only: the vector and a record’s change time do not change it; its text does', () => {
    const random = new Seeded(3);
    const note = readKind(NOTE, randomNote(random));
    assert.ok(note.status === 'read');
    const restamped = { ...note.entry, at: instantText(AT.add({ hours: 5 })), rev: stampRev(note.entry.rev, DEVICE, 1000) };
    assert.equal(contentFingerprint(NOTE, restamped), contentFingerprint(NOTE, note.entry));
    const edited = { ...note.entry, text: `${note.entry.text}!` };
    assert.notEqual(contentFingerprint(NOTE, edited), contentFingerprint(NOTE, note.entry));
    const tally = readKind(TALLY, randomTally(random));
    assert.ok(tally.status === 'read');
    assert.notEqual(contentFingerprint(TALLY, { ...tally.entry, at: instantText(AT.add({ hours: 5 })) }), contentFingerprint(TALLY, tally.entry), "a fact's moment is its content");
  });
});
