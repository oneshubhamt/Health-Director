/**
 * Codecs: every value read from storage or about to be written is checked by one (DATA §1, the table
 * of kinds). A codec gives back a fresh value built only from what it knows, so nothing unknown slips
 * through, or the first problem it found.
 *
 * A problem names the field by its path (`settings.theme`, `rev.inst_…`) and says what is wrong with
 * it. It never repeats the value, so a problem can go into diagnostics without carrying anyone's
 * content (BUILD §2, copy diagnostics). Whole or not at all: one wrong field refuses the whole value.
 */

import { isOneOf } from './choices.ts';

export interface Problem {
  /** Where the problem is, as a path of field names and list positions. */
  readonly path: string;
  /** What is wrong, in plain words, without the value itself. */
  readonly says: string;
}

export type Decoding<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly problem: Problem };

export interface Codec<T> {
  /** Checks `value`, found at `path`, and returns a fresh copy of it or the first problem. */
  readonly decode: (value: unknown, path: string) => Decoding<T>;
}

/** A field that may be missing. Missing is stored as missing, never as `null` or `undefined` (DATA §1). */
export interface Optional<T> {
  readonly optional: Codec<T>;
}

export type Field = Codec<unknown> | Optional<unknown>;
export type Shape = Readonly<Record<string, Field>>;

type RequiredKeys<S extends Shape> = { [K in keyof S]: S[K] extends Optional<unknown> ? never : K }[keyof S];
type OptionalKeys<S extends Shape> = { [K in keyof S]: S[K] extends Optional<unknown> ? K : never }[keyof S];
type Simplify<T> = { [K in keyof T]: T[K] } & {};

/** The value an object codec gives for a shape: required fields, then those that may be missing. */
export type ObjectOf<S extends Shape> = Simplify<
  { readonly [K in RequiredKeys<S>]: S[K] extends Codec<infer T> ? T : never } & {
    readonly [K in OptionalKeys<S>]?: S[K] extends Optional<infer T> ? T : never;
  }
>;

/** What a codec gives. */
export type Decoded<C> = C extends Codec<infer T> ? T : never;

export function succeed<T>(value: T): Decoding<T> {
  return { ok: true, value };
}

export function fail<T>(path: string, says: string): Decoding<T> {
  return { ok: false, problem: { path, says } };
}

/** The path of a field inside the value at `path`. */
export function within(path: string, key: string | number): string {
  if (typeof key === 'number') return `${path}[${String(key)}]`;
  return path === '' ? key : `${path}.${key}`;
}

/** A plain object: what JSON and IndexedDB give back, and nothing with a class of its own. */
export function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** A value checked by a type guard; strings and numbers are copied by value, so nothing is shared. */
/* @__NO_SIDE_EFFECTS__ */
export function guarded<T>(guard: (value: unknown) => value is T, says: string): Codec<T> {
  return {
    decode: (value, path) => (guard(value) ? succeed(value) : fail(path, says)),
  };
}

/** Exactly this value. */
/* @__NO_SIDE_EFFECTS__ */
export function literal<const L extends string | number | boolean>(expected: L): Codec<L> {
  return guarded((value): value is L => value === expected, `is not ${JSON.stringify(expected)}`);
}

/** One of a closed list of words. */
/* @__NO_SIDE_EFFECTS__ */
export function oneOf<const T extends string>(options: readonly T[]): Codec<T> {
  return guarded((value): value is T => isOneOf(options, value), `is not one of ${options.join(', ')}`);
}

/** A whole number from `min` to `max`, both included. */
/* @__NO_SIDE_EFFECTS__ */
export function wholeNumber(min: number, max: number): Codec<number> {
  return guarded(
    (value): value is number => Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max,
    `is not a whole number from ${String(min)} to ${String(max)}`,
  );
}

/** A finite number greater than `above` and at most `max`. */
/* @__NO_SIDE_EFFECTS__ */
export function numberAbove(above: number, max: number): Codec<number> {
  return guarded(
    (value): value is number =>
      typeof value === 'number' && Number.isFinite(value) && value > above && value <= max,
    `is not a number above ${String(above)} and at most ${String(max)}`,
  );
}

let graphemes: Intl.Segmenter | null = null;

/** How many characters the text has, as a person sees them (a Devanagari syllable or an emoji is one). */
export function characterCount(value: string): number {
  graphemes ??= new Intl.Segmenter('en', { granularity: 'grapheme' });
  let count = 0;
  for (const segment of graphemes.segment(value)) if (segment.segment !== '') count += 1;
  return count;
}

/** Text of `min` to `max` characters, counted as a person sees them. */
/* @__NO_SIDE_EFFECTS__ */
export function text(min: number, max: number): Codec<string> {
  return guarded((value): value is string => {
    if (typeof value !== 'string') return false;
    const length = characterCount(value);
    return length >= min && length <= max;
  }, `is not text of ${String(min)} to ${String(max)} characters`);
}

/* @__NO_SIDE_EFFECTS__ */
export function optional<T>(codec: Codec<T>): Optional<T> {
  return { optional: codec };
}

function isOptional(field: Field): field is Optional<unknown> {
  return 'optional' in field;
}

/**
 * Copies the fields of `shape` from `source` into `out`, each checked by its codec. It returns false at
 * the first problem, which it records; when it returns true, `out` holds exactly the shape's fields.
 */
function fill<S extends Shape>(
  shape: S,
  source: Readonly<Record<string, unknown>>,
  path: string,
  out: Record<string, unknown>,
  problems: Problem[],
): out is Record<string, unknown> & ObjectOf<S> {
  for (const key of Object.keys(source)) {
    if (!Object.hasOwn(shape, key)) {
      problems.push({ path: within(path, key), says: 'is not a known field' });
      return false;
    }
  }
  for (const [key, field] of Object.entries(shape)) {
    const here = within(path, key);
    const present = Object.hasOwn(source, key);
    if (!present) {
      if (isOptional(field)) continue;
      problems.push({ path: here, says: 'is missing' });
      return false;
    }
    const decoded = (isOptional(field) ? field.optional : field).decode(source[key], here);
    if (!decoded.ok) {
      problems.push(decoded.problem);
      return false;
    }
    out[key] = decoded.value;
  }
  return true;
}

/** An object with exactly these fields: a missing required field or an unknown one refuses it. */
/* @__NO_SIDE_EFFECTS__ */
export function object<const S extends Shape>(shape: S): Codec<ObjectOf<S>> {
  return {
    decode: (value, path) => {
      if (!isPlainObject(value)) return fail(path, 'is not an object');
      const out: Record<string, unknown> = {};
      const problems: Problem[] = [];
      if (!fill(shape, value, path, out, problems)) {
        const [problem] = problems;
        return problem === undefined ? fail(path, 'could not be read') : { ok: false, problem };
      }
      return succeed(out);
    },
  };
}

/** A list of at most `max` items, each checked by `item`. */
/* @__NO_SIDE_EFFECTS__ */
export function list<T>(item: Codec<T>, max: number): Codec<readonly T[]> {
  return {
    decode: (value, path) => {
      if (!Array.isArray(value)) return fail(path, 'is not a list');
      if (value.length > max) return fail(path, `has more than ${String(max)} items`);
      const out: T[] = [];
      for (const [index, entry] of value.entries()) {
        const decoded = item.decode(entry, within(path, index));
        if (!decoded.ok) return decoded;
        out.push(decoded.value);
      }
      return succeed(out);
    },
  };
}
