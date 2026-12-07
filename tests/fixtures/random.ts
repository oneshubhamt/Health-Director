/**
 * A seeded generator, so a test that tries many values tries the same ones every run (BUILD §3: be
 * deterministic). Mulberry32: small, fast and good enough for picking test values.
 */

export class Seeded {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** A number from 0 (included) to 1 (excluded). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** A whole number from `min` to `max`, both included. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick<T>(options: readonly T[]): T {
    const value = options[this.int(0, options.length - 1)];
    if (value === undefined) throw new Error('Nothing to pick from.');
    return value;
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  /** Text of `min` to `max` characters, mixing Latin, Devanagari and an emoji now and then. */
  text(min: number, max: number): string {
    const pieces = ['a', 'Z', '7', ' ', 'मा', 'ँ', 'क्ष', 'é', '🙂', '-'];
    let out = this.pick(['a', 'ब', 'Q']);
    const length = this.int(min, max);
    while ([...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(out)].length < length) out += this.pick(pieces);
    return out.trim() === out ? out : `${out.trim()}x`;
  }
}
