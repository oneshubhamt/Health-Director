/**
 * The typed English/Hindi word list (BUILD §1, rule 7; PLAN §5–6).
 *
 * English declares the keys; Hindi must have exactly the same ones, which the compiler checks.
 * A word that takes values is a function in both lists, with the same parameters.
 */

import type { Language } from '../../../domain/choices.ts';
import { RULES } from '../../../core/rules.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';

type Word = string | ((...values: never[]) => string);

/** The shape every language's list must have: English's keys, with plain strings widened. */
export type WordList = {
  readonly [K in keyof typeof en]: (typeof en)[K] extends string ? string : (typeof en)[K];
};

export type WordKey = keyof WordList;

/** The keys whose word is plain text: the ones that take no values. */
export type TextKey = { readonly [K in WordKey]: WordList[K] extends string ? K : never }[WordKey];

/** Whether `value` is a key of the word list. */
export function isWordKey(value: unknown): value is WordKey {
  return typeof value === 'string' && Object.hasOwn(en, value);
}

const LISTS: Readonly<Record<Language, WordList>> = { en, hi };

export function wordsFor(lang: Language): WordList {
  return LISTS[lang];
}

/** Labels of the Simple presentation start with this. */
export const SIMPLE_PREFIX = 'simple.';

/** Counts the words in a label: runs of text containing at least one letter or digit. */
export function countWords(label: string): number {
  return label.split(/\s+/u).filter((part) => /[\p{L}\p{N}]/u.test(part)).length;
}

export type SimpleLabelProblem =
  | { readonly lang: string; readonly key: string; readonly problem: 'too long'; readonly words: number }
  | { readonly lang: string; readonly key: string; readonly problem: 'not plain text' };

/**
 * Finds Simple labels that break its rules, in every language: longer than the word limit, or not
 * plain text. A Simple label never takes values (it shows no numbers, PLAN §6), so a function there
 * is reported rather than skipped.
 */
export function simpleLabelProblems(
  lists: Readonly<Record<string, Readonly<Record<string, Word>>>>,
  limit: number = RULES.simpleLabelMaxWords,
): SimpleLabelProblem[] {
  const found: SimpleLabelProblem[] = [];
  for (const [lang, list] of Object.entries(lists)) {
    for (const [key, word] of Object.entries(list)) {
      if (!key.startsWith(SIMPLE_PREFIX)) continue;
      if (typeof word !== 'string') {
        found.push({ lang, key, problem: 'not plain text' });
        continue;
      }
      const words = countWords(word);
      if (words > limit) found.push({ lang, key, problem: 'too long', words });
    }
  }
  return found;
}
