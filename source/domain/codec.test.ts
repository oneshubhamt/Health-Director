import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { characterCount, list, literal, object, oneOf, optional, text, wholeNumber, type Codec } from './codec.ts';

function problemOf<T>(codec: Codec<T>, value: unknown): string {
  const decoded = codec.decode(value, 'thing');
  assert.ok(!decoded.ok, `${JSON.stringify(value)} should be refused`);
  return `${decoded.problem.path} ${decoded.problem.says}`;
}

const SHAPE = object({
  name: text(1, 10),
  count: wholeNumber(0, 5),
  mood: optional(oneOf(['calm', 'busy'])),
  tags: list(text(1, 4), 3),
  kind: literal('demo'),
});

describe('codecs', () => {
  it('give back a fresh copy of exactly the known fields', () => {
    const value = { name: 'Maa', count: 2, tags: ['a'], kind: 'demo' };
    const decoded = SHAPE.decode(value, 'thing');
    assert.ok(decoded.ok);
    assert.deepEqual(decoded.value, value);
    assert.notEqual(decoded.value, value);
    assert.notEqual(decoded.value.tags, value.tags);
  });

  it('keep missing as missing: an optional field left out stays out', () => {
    const decoded = SHAPE.decode({ name: 'Maa', count: 0, tags: [], kind: 'demo' }, 'thing');
    assert.ok(decoded.ok);
    assert.equal(Object.hasOwn(decoded.value, 'mood'), false);
  });

  it('refuse the whole value for one wrong field, naming that field and never its value', () => {
    const good = { name: 'Maa', count: 2, tags: ['a'], kind: 'demo' };
    const cases: readonly (readonly [unknown, string])[] = [
      [{ ...good, name: '' }, 'thing.name is not text of 1 to 10 characters'],
      [{ ...good, count: 2.5 }, 'thing.count is not a whole number from 0 to 5'],
      [{ ...good, count: 6 }, 'thing.count is not a whole number from 0 to 5'],
      [{ ...good, mood: 'sad' }, 'thing.mood is not one of calm, busy'],
      [{ ...good, mood: undefined }, 'thing.mood is not one of calm, busy'],
      [{ ...good, mood: null }, 'thing.mood is not one of calm, busy'],
      [{ ...good, tags: ['a', 'toolong'] }, 'thing.tags[1] is not text of 1 to 4 characters'],
      [{ ...good, tags: ['a', 'b', 'c', 'd'] }, 'thing.tags has more than 3 items'],
      [{ ...good, kind: 'other' }, 'thing.kind is not "demo"'],
      [{ ...good, extra: 'Secret' }, 'thing.extra is not a known field'],
      [{ name: 'Maa', count: 2, kind: 'demo' }, 'thing.tags is missing'],
      [[good], 'thing is not an object'],
      [new Date(0), 'thing is not an object'],
      [null, 'thing is not an object'],
    ];
    for (const [value, expected] of cases) {
      const problem = problemOf(SHAPE, value);
      assert.equal(problem, expected);
      assert.ok(!problem.includes('Secret') && !problem.includes('Maa'));
    }
  });

  it('count characters as a person sees them', () => {
    // A syllable with its vowel sign and candrabindu is one character to a reader.
    assert.equal(characterCount('माँ'), 1);
    assert.equal(characterCount('शुभम'), 3);
    assert.equal(characterCount('👨‍👩‍👧'), 1);
    assert.equal(characterCount('abc'), 3);
    assert.equal(characterCount(''), 0);
  });
});
