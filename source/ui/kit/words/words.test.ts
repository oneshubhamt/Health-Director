import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RULES } from '../../../core/rules.ts';
import { LANGUAGES } from '../../../domain/choices.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';
import { countWords, simpleLabelProblems, wordsFor } from './words.ts';

/** A label of exactly `n` words. */
function wordsLong(n: number): string {
  return Array.from({ length: n }, () => 'शब्द').join(' ');
}

describe('the English/Hindi word list', () => {
  it('has the same keys in Hindi as in English (the compiler checks this too)', () => {
    assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
  });

  it('gives every language a full list', () => {
    for (const lang of LANGUAGES) {
      const list = wordsFor(lang);
      for (const key of Object.keys(en)) assert.ok(key in list, `${lang} has ${key}`);
    }
  });

  it('has no empty words and no exclamation marks (PLAN §4: plain words), with or without values', () => {
    for (const [lang, list] of Object.entries({ en, hi })) {
      for (const [key, word] of Object.entries(list)) {
        const text = typeof word === 'function' ? word('a value') : word;
        assert.ok(text.trim().length > 0, `${lang} ${key} is not empty`);
        assert.ok(!text.includes('!'), `${lang} ${key} has no exclamation mark`);
        if (typeof word === 'function') assert.ok(text.includes('a value'), `${lang} ${key} shows its value`);
      }
    }
  });

  it('keeps every Simple label within the word limit, in both languages', () => {
    assert.deepEqual(simpleLabelProblems({ en, hi }), []);
  });
});

describe('the Simple word-limit check', () => {
  const limit = RULES.simpleLabelMaxWords;

  it('counts words, not symbols, in Hindi and English', () => {
    assert.equal(countWords('हो गया'), 2);
    assert.equal(countWords('आज नहीं'), 2);
    assert.equal(countWords('दाल · रोटी'), 2);
    assert.equal(countWords('  Not   today  '), 2);
    assert.equal(countWords('15 मिनट'), 2);
    assert.equal(countWords(''), 0);
  });

  it('fails a Simple label one word over the limit, and passes one at the limit', () => {
    const problems = simpleLabelProblems({
      hi: { 'simple.atLimit': wordsLong(limit), 'simple.over': wordsLong(limit + 1) },
    });
    assert.deepEqual(problems, [{ lang: 'hi', key: 'simple.over', problem: 'too long', words: limit + 1 }]);
  });

  it('fails a Simple label that takes values, since Simple shows no numbers', () => {
    const problems = simpleLabelProblems({ en: { 'simple.count': (n: number) => `${String(n)} done` } });
    assert.deepEqual(problems, [{ lang: 'en', key: 'simple.count', problem: 'not plain text' }]);
  });

  it('leaves labels of other presentations alone', () => {
    assert.deepEqual(simpleLabelProblems({ en: { 'gym.long': 'a label of more than four plain words' } }), []);
  });
});
