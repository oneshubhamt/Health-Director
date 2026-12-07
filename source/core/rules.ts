/**
 * Every threshold and number the app's behaviour depends on, named, with its reason and source
 * (BUILD §1, rule 6).
 *
 * A number used in a rule of the product belongs here, not inline in the code that uses it. Each
 * package adds the numbers its code relies on. Engineering caps and budgets (sizes, counts, timings)
 * are contracts and live in `contracts/`; reference tables live in `content/` with their sources.
 *
 * The values and their notes are two objects so that only the values reach the browser: code
 * imports `RULES`, and the bundler leaves `RULE_NOTES` behind. The notes' type has every key of
 * `RULES`, so a number without its reason and source is a compile error.
 */

export const RULES = {
  simpleLabelMaxWords: 4,
  textScaleMin: 1,
  textScaleMax: 2,
  textScaleStep: 0.125,
  simpleScale: 1.375,
  undoSeconds: 8,
} as const;

export type RuleId = keyof typeof RULES;

export interface RuleNote {
  readonly unit: string;
  /** Why the number is what it is. */
  readonly reason: string;
  /** Where it comes from: a document section, a published source, or the owner. */
  readonly source: string;
}

export const RULE_NOTES: { readonly [K in RuleId]: RuleNote } = {
  simpleLabelMaxWords: {
    unit: 'words',
    reason:
      'The Simple presentation is for someone who reads Hindi, plus very simple English of 3–4 words at ' +
      'most. A label longer than four words is not read at a glance.',
    source: 'PLAN §2 and §6 (owner, 1 Dec 2026)',
  },
  textScaleMin: {
    unit: 'times the base text size',
    reason:
      'The design is drawn at its base size, the smallest text the app shows (nothing below 12 px, PLAN §12). ' +
      'It is also the size used before anyone has chosen one.',
    source: 'PLAN §12; set in package 1.1, reviewed with the design kit in 1.4',
  },
  textScaleMax: {
    unit: 'times the base text size',
    reason:
      'Simple is the largest presentation (about 20–22 px text, PLAN §6). A stored scale beyond twice the base ' +
      'size is not one the app wrote, so it is capped rather than drawn.',
    source: 'PLAN §6; set in package 1.1, kept in 1.3 (the largest step in settings)',
  },
  textScaleStep: {
    unit: 'times the base text size',
    reason:
      'Settings make text larger or smaller one step at a time. An eighth of the base size (2 px of 16) is a change ' +
      'the eye notices, and the steps land on Simple’s size; eight steps span the base size to twice it.',
    source: 'Package 1.3, from PLAN §6 and §12',
  },
  simpleScale: {
    unit: 'times the base text size',
    reason:
      'Simple’s text is about 20–22 px (PLAN §6). Over a 16 px base, 1.375 gives 22 px, the top of that range, for a ' +
      'reader who struggles; main buttons 44 px tall at the base size become about 60 px (PLAN §6: 56–64 px).',
    source: 'PLAN §6; set in package 1.3, to be tried with the owner’s mother in phase 2',
  },
  undoSeconds: {
    unit: 'seconds',
    reason:
      'Undo reverses the last thing done, from a line at the foot of the screen, for a few seconds (DATA §1). Long ' +
      'enough to notice a wrong tap and reach the line; after that the record itself can be corrected.',
    source: "DATA §1; eight seconds as in Practice Director's rules (§12)",
  },
};
