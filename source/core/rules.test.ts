import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RULES, RULE_NOTES, type RuleId } from './rules.ts';

/** The rules as plain numbers: the laws below hold for whatever values the rules are given. */
const rules: Readonly<Record<RuleId, number>> = RULES;

describe('core/rules.ts', () => {
  it('gives every number a unit, a reason and a source, and no note is left over', () => {
    assert.deepEqual(Object.keys(RULE_NOTES).sort(), Object.keys(RULES).sort());
    for (const [id, note] of Object.entries(RULE_NOTES)) {
      assert.ok(note.unit.trim().length > 0, `${id} has a unit`);
      assert.ok(note.reason.trim().length > 0, `${id} has a reason`);
      assert.ok(note.source.trim().length > 0, `${id} has a source`);
    }
  });

  it('holds only finite numbers', () => {
    for (const [id, value] of Object.entries(rules)) assert.ok(Number.isFinite(value), id);
  });

  it('keeps the text scale bounds in order', () => {
    assert.ok(rules.textScaleMin > 0);
    assert.ok(rules.textScaleMin < rules.textScaleMax);
  });

  it('counts the Simple word limit in whole words', () => {
    assert.ok(Number.isInteger(rules.simpleLabelMaxWords) && rules.simpleLabelMaxWords > 0);
  });
});
