/**
 * Each budget has a test (BUILD §3). Budgets whose subject is not built yet are reported as to-do,
 * naming the package that brings it; the rest are measured and must be within their limits.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { PERFORMANCE_BUDGETS } from '../contracts/performance-budgets.ts';
import { MEASUREMENTS, budgetIds, judge } from '../tools/budgets.ts';
import { ROOT } from '../tools/repo.ts';

describe('performance budgets', () => {
  for (const id of budgetIds()) {
    const budget = PERFORMANCE_BUDGETS[id];
    const measurement = MEASUREMENTS[id];
    if (measurement.status === 'pending') {
      it(`${id}: ${budget.measures}`, { todo: `measured from package ${measurement.until}: ${measurement.why}` }, () => {
        assert.match(measurement.until, /^\d+\.\d+$/u);
      });
      continue;
    }
    if (measurement.status === 'in-browser') {
      it(`${id}: ${budget.measures}, measured in Chromium by ${measurement.by}`, () => {
        const test = fs.readFileSync(path.join(ROOT, measurement.by), 'utf8');
        assert.ok(test.includes(`PERFORMANCE_BUDGETS.${id}`), `${measurement.by} judges ${id} against its budget`);
        assert.match(test, /\bjudge\(/u, `${measurement.by} judges with the harness's own judge`);
      });
      continue;
    }
    it(`${id}: ${budget.measures}, within ${String(budget.limit)} ${budget.unit}`, async (t) => {
      const verdict = judge(budget, await measurement.measure());
      t.diagnostic(`${id}: ${String(verdict.value)} of ${String(verdict.limit)} ${budget.unit}`);
      assert.ok(verdict.within, `${id} is ${String(verdict.value)} ${budget.unit}; the budget is ${String(verdict.limit)}`);
    });
  }
});

describe('the budget harness', () => {
  it('has a measurement or a pending note for every budget, and nothing else', () => {
    assert.deepEqual(Object.keys(MEASUREMENTS).sort(), Object.keys(PERFORMANCE_BUDGETS).sort());
  });

  it('fails a value over the limit, and passes one at or under it', () => {
    const budget = { limit: 100 };
    assert.equal(judge(budget, 101).within, false);
    assert.equal(judge(budget, 100).within, true);
    assert.equal(judge(budget, 0).within, true);
  });

  it('fails a measurement that is not a real size or time', () => {
    const budget = { limit: 100 };
    for (const broken of [Number.NaN, Number.POSITIVE_INFINITY, -1]) assert.equal(judge(budget, broken).within, false);
  });
});
