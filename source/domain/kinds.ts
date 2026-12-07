/**
 * The table of kinds (DATA §1): every kind of record and fact is declared once, here, with its fields,
 * its codec (checked on every read and write), its format number from the format ledger, and the
 * shape the sync engine will need (DATA §2, "Ready for the sync engine").
 *
 * A kind joins the table with the package that first stores it: the gym's sets, workouts and body
 * measurements with packages 1.5–1.6, slots, plan items and what was kept of them with phase 2. Until
 * then the records and facts stores are laid out and empty. Settings and profiles, which package 1.2
 * stores, are declared in `settings.ts` and `profile.ts`.
 *
 * Data in a format this version cannot read is held: kept out of reads, refused for writes, never
 * changed (data rule 4). Reading an entry says which, and why.
 */

import { STORES } from '../../contracts/canonical-identities.ts';
import type { FormatEntry } from '../../contracts/format-ledger.ts';
import { isOneOf } from './choices.ts';
import {
  fail,
  isPlainObject,
  object,
  succeed,
  within,
  type Codec,
  type Decoding,
  type ObjectOf,
  type Problem,
  type Shape,
} from './codec.ts';
import { ENTRY_ID_CODEC, ENVELOPE_FIELDS, REV_CODEC, type Envelope, type EntryId } from './envelope.ts';
import { ISO_DAY_CODEC, ISO_INSTANT_CODEC, type IsoDay, type IsoInstant } from './time.ts';

/**
 * How the sync engine will treat a kind (Study Director's `sync-design.md` §5). Metadata only: nothing
 * reads it until sync is built.
 */
export interface SyncShape {
  /** The entry's stable key. Always its id here; a setting's id is its key. */
  readonly key: 'id';
  /** What the content fingerprint covers: a record's fields, or a fact's fields with when it happened. */
  readonly fingerprint: 'fields' | 'fields-and-time';
  /** How the kind is cut into repository packs: by hash, by month (facts) or as a single pack. */
  readonly shard: 'hash' | 'month' | 'single';
  /** When two devices changed the same entry: the later change wins, or the person decides. */
  readonly conflict: 'laterWins' | 'review';
  /** Whether a deletion travels as a tombstone. */
  readonly tombstones: boolean;
  /** Sent at once, or about a minute after editing stops. */
  readonly send: 'immediate' | 'settle';
}

export type EntryStore = 'records' | 'facts';

/** The envelope of a record of kind `K`. */
export interface RecordEnvelope<K extends string = string> extends Envelope {
  readonly id: EntryId;
  readonly kind: K;
}

/** The envelope of a fact of kind `K`: also the day it counts on (the 04:00 day, PLAN §9). */
export interface FactEnvelope<K extends string = string> extends RecordEnvelope<K> {
  readonly day: IsoDay;
}

/** When a fact happened and the day it counts on: given by the command that records or corrects it. */
export interface FactTiming {
  readonly at: IsoInstant;
  readonly day: IsoDay;
}

/** A kind of record or fact, as the table declares it. `E` is a stored entry; `C` is what a command supplies. */
export interface KindDeclaration<E extends Envelope = Envelope, C = unknown> {
  readonly kind: string;
  readonly store: EntryStore;
  readonly format: FormatEntry;
  readonly sync: SyncShape;
  /** The kind's own field names, besides the envelope. */
  readonly fields: readonly string[];
  /** Checks a whole stored entry. */
  readonly entry: Codec<E>;
  /** Checks what a command gives to create or replace one (for a fact, also when it happened and its day). */
  readonly content: Codec<C>;
}

export type AnyKind = KindDeclaration;

/** A record's entry: the envelope and the kind's fields. */
export type RecordEntry<K extends string, S extends Shape> = RecordEnvelope<K> & ObjectOf<S>;
/** A fact's entry: the envelope, its day, and the kind's fields. */
export type FactEntry<K extends string, S extends Shape> = FactEnvelope<K> & ObjectOf<S>;
/** What creates or replaces a fact: its fields, when it happened and its day. */
export type FactContent<S extends Shape> = FactTiming & ObjectOf<S>;

function checkFields(kind: string, shape: Shape): readonly string[] {
  if (!/^[a-z][a-z0-9-]{0,31}$/u.test(kind)) throw new Error(`${kind} is not a kind name.`);
  const fields = Object.keys(shape);
  for (const field of fields) {
    if (isOneOf(ENVELOPE_FIELDS, field)) {
      throw new Error(`The kind ${kind} may not have a field named ${field}: the envelope has it.`);
    }
  }
  return fields;
}

/** Splits a stored entry into the envelope's fields and the rest. */
function split(raw: Readonly<Record<string, unknown>>, envelope: readonly string[]): {
  readonly envelope: Readonly<Record<string, unknown>>;
  readonly rest: Readonly<Record<string, unknown>>;
} {
  const own: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (envelope.includes(key)) own[key] = value;
    else rest[key] = value;
  }
  return { envelope: own, rest };
}

const RECORD_ENVELOPE_FIELDS = ['id', 'kind', 'v', 'at', 'rev'] as const;
const FACT_ENVELOPE_FIELDS = [...RECORD_ENVELOPE_FIELDS, 'day'] as const;

function decodeRecordEnvelope<K extends string>(
  kind: K,
  format: FormatEntry,
  raw: Readonly<Record<string, unknown>>,
  path: string,
): Decoding<RecordEnvelope<K>> {
  const id = ENTRY_ID_CODEC.decode(raw['id'], within(path, 'id'));
  if (!id.ok) return id;
  if (raw['kind'] !== kind) return fail(within(path, 'kind'), `is not ${kind}`);
  if (raw['v'] !== format.current) return fail(within(path, 'v'), `is not format ${String(format.current)}`);
  const at = ISO_INSTANT_CODEC.decode(raw['at'], within(path, 'at'));
  if (!at.ok) return at;
  const rev = REV_CODEC.decode(raw['rev'], within(path, 'rev'));
  if (!rev.ok) return rev;
  return succeed({ id: id.value, kind, v: format.current, at: at.value, rev: rev.value });
}

/** Checks whatever is missing or unknown among the envelope's own fields. */
function envelopeFieldsPresent(raw: Readonly<Record<string, unknown>>, fields: readonly string[], path: string): Decoding<true> {
  for (const field of fields) {
    if (!Object.hasOwn(raw, field)) return fail(within(path, field), 'is missing');
  }
  return succeed(true);
}

function timing(raw: Readonly<Record<string, unknown>>, path: string): Decoding<FactTiming> {
  const at = ISO_INSTANT_CODEC.decode(raw['at'], within(path, 'at'));
  if (!at.ok) return at;
  const day = ISO_DAY_CODEC.decode(raw['day'], within(path, 'day'));
  if (!day.ok) return day;
  return succeed({ at: at.value, day: day.value });
}

interface KindSpec<K extends string, S extends Shape> {
  readonly kind: K;
  readonly format: FormatEntry;
  readonly fields: S;
  readonly sync: SyncShape;
}

/** Declares a kind of record: replaced in place; `at` is when it last changed. */
export function declareRecord<const K extends string, const S extends Shape>(
  spec: KindSpec<K, S>,
): KindDeclaration<RecordEntry<K, S>, ObjectOf<S>> {
  const fields = checkFields(spec.kind, spec.fields);
  const own = object(spec.fields);
  return {
    kind: spec.kind,
    store: STORES.records,
    format: spec.format,
    sync: spec.sync,
    fields,
    entry: {
      decode: (raw, path) => {
        if (!isPlainObject(raw)) return fail(path, 'is not an object');
        const parts = split(raw, RECORD_ENVELOPE_FIELDS);
        const present = envelopeFieldsPresent(parts.envelope, RECORD_ENVELOPE_FIELDS, path);
        if (!present.ok) return present;
        const envelope = decodeRecordEnvelope(spec.kind, spec.format, parts.envelope, path);
        if (!envelope.ok) return envelope;
        const content = own.decode(parts.rest, path);
        if (!content.ok) return content;
        return succeed({ ...content.value, ...envelope.value });
      },
    },
    content: own,
  };
}

/** Declares a kind of fact: written once, corrected in place; `at` is when it happened. */
export function declareFact<const K extends string, const S extends Shape>(
  spec: KindSpec<K, S>,
): KindDeclaration<FactEntry<K, S>, FactContent<S>> {
  const fields = checkFields(spec.kind, spec.fields);
  const own = object(spec.fields);
  return {
    kind: spec.kind,
    store: STORES.facts,
    format: spec.format,
    sync: spec.sync,
    fields,
    entry: {
      decode: (raw, path) => {
        if (!isPlainObject(raw)) return fail(path, 'is not an object');
        const parts = split(raw, FACT_ENVELOPE_FIELDS);
        const present = envelopeFieldsPresent(parts.envelope, FACT_ENVELOPE_FIELDS, path);
        if (!present.ok) return present;
        const envelope = decodeRecordEnvelope(spec.kind, spec.format, parts.envelope, path);
        if (!envelope.ok) return envelope;
        const when = timing(parts.envelope, path);
        if (!when.ok) return when;
        const content = own.decode(parts.rest, path);
        if (!content.ok) return content;
        return succeed({ ...content.value, ...envelope.value, day: when.value.day });
      },
    },
    content: {
      decode: (raw, path) => {
        if (!isPlainObject(raw)) return fail(path, 'is not an object');
        const parts = split(raw, ['at', 'day']);
        const present = envelopeFieldsPresent(parts.envelope, ['at', 'day'], path);
        if (!present.ok) return present;
        const when = timing(parts.envelope, path);
        if (!when.ok) return when;
        const content = own.decode(parts.rest, path);
        if (!content.ok) return content;
        return succeed({ ...content.value, ...when.value });
      },
    },
  };
}

/**
 * The kinds of records and facts this version stores. Empty in package 1.2: the stores, their indexes,
 * the codecs and the one write path are ready, and each kind arrives with the package that uses it.
 */
export const KINDS: readonly AnyKind[] = [];

/** Why an entry is held rather than read. */
export type HeldWhy = 'newer-format' | 'unknown-kind' | 'unreadable';

/** An entry this version cannot read. It names no content: only where it is and why. */
export interface Held {
  readonly id: string | null;
  readonly kind: string | null;
  readonly v: number | null;
  readonly why: HeldWhy;
  /** For an unreadable entry, the field at fault. */
  readonly problem: Problem | null;
}

export type Reading<E> = { readonly status: 'read'; readonly entry: E } | { readonly status: 'held'; readonly held: Held };

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function wholeOrNull(value: unknown): number | null {
  return Number.isSafeInteger(value) ? Number(value) : null;
}

/** The envelope's own description of an entry: its id, kind and format, as far as they can be told. */
export function heldAs(raw: unknown, why: HeldWhy, problem: Problem | null): Held {
  const fields = isPlainObject(raw) ? raw : {};
  return {
    id: textOrNull(fields['id']),
    kind: textOrNull(fields['kind']),
    v: wholeOrNull(fields['v']),
    why,
    problem,
  };
}

/**
 * Reads a stored entry of a known kind and format. An entry in a newer format, or in an older one this
 * version has no reader for, is held, as is one its codec refuses.
 */
export function readEntry<E>(format: FormatEntry, entry: Codec<E>, raw: unknown, path: string): Reading<E> {
  const v = isPlainObject(raw) ? raw['v'] : undefined;
  if (typeof v === 'number' && Number.isSafeInteger(v)) {
    if (v > format.current) return { status: 'held', held: heldAs(raw, 'newer-format', null) };
    if (!format.readable.includes(v)) {
      return { status: 'held', held: heldAs(raw, 'unreadable', { path: `${path}.v`, says: 'is a format with no reader' }) };
    }
  }
  const decoded = entry.decode(raw, path);
  if (!decoded.ok) return { status: 'held', held: heldAs(raw, 'unreadable', decoded.problem) };
  return { status: 'read', entry: decoded.value };
}

/** Reads a stored entry of one declared kind. */
export function readKind<E extends Envelope>(declaration: KindDeclaration<E>, raw: unknown): Reading<E> {
  if (isPlainObject(raw) && raw['kind'] !== declaration.kind) {
    return { status: 'held', held: heldAs(raw, 'unknown-kind', null) };
  }
  return readEntry(declaration.format, declaration.entry, raw, declaration.kind);
}

/** Reads any stored record or fact, finding its kind in `table`; a kind not in the table is held. */
export function readAnyEntry(table: readonly AnyKind[], store: EntryStore, raw: unknown): Reading<Envelope> {
  const kind = isPlainObject(raw) ? raw['kind'] : undefined;
  const declaration = table.find((candidate) => candidate.kind === kind && candidate.store === store);
  if (declaration === undefined) return { status: 'held', held: heldAs(raw, 'unknown-kind', null) };
  return readKind(declaration, raw);
}

/**
 * The content fingerprint the sync engine compares (DATA §2): the kind, id, format and the kind's own
 * fields, with a fact's moment and day, as text with sorted keys. The version vector and a record's
 * change time are not content, so two devices holding the same content agree.
 */
export function contentFingerprint(declaration: AnyKind, entry: Envelope): string {
  const named: Record<string, unknown> = { id: entry.id, kind: entry.kind, v: entry.v };
  const source: Readonly<Record<string, unknown>> = { ...entry };
  if (declaration.sync.fingerprint === 'fields-and-time') {
    named['at'] = entry.at;
    named['day'] = source['day'];
  }
  for (const field of declaration.fields) {
    if (Object.hasOwn(source, field)) named[field] = source[field];
  }
  return canonicalJson(named);
}

/** JSON with every object's keys sorted, so equal values give equal text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return value === undefined ? 'null' : JSON.stringify(value);
}
