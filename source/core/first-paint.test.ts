import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { StartupMirror } from '../domain/startup-mirror.ts';
import { MIRROR_STATUSES } from '../domain/startup-mirror.ts';
import { clampScale, firstRunPaint, planFirstPaint } from './first-paint.ts';
import { RULES } from './rules.ts';

const MIRROR: StartupMirror = {
  v: 1,
  theme: 'dark',
  lang: 'hi',
  scale: 1.375,
  presentation: 'simple',
  profile: 'prof_maa_1765100000000_k3x9',
};

describe('the first paint', () => {
  it('follows a usable mirror exactly', () => {
    assert.deepEqual(planFirstPaint({ status: 'read', mirror: MIRROR }), {
      lang: 'hi',
      theme: 'dark',
      scale: 1.375,
      presentation: 'simple',
      profileScope: 'prof_maa_1765100000000_k3x9',
      mirror: 'read',
    });
  });

  it('starts from the first-run defaults whenever the mirror cannot be used, and says why', () => {
    for (const status of MIRROR_STATUSES) {
      if (status === 'read') continue;
      const reading =
        status === 'newer'
          ? ({ status, v: 2 } as const)
          : status === 'unreadable'
            ? ({ status, why: 'theme' } as const)
            : ({ status } as const);
      const paint = planFirstPaint(reading);
      assert.deepEqual(paint, firstRunPaint(status));
      assert.equal(paint.mirror, status);
      assert.equal(paint.profileScope, null, 'no profile is guessed');
      assert.equal(paint.presentation, null, 'no presentation is guessed');
    }
  });

  it('keeps the scale within the rules: below is raised, above is capped, between is kept', () => {
    assert.equal(clampScale(RULES.textScaleMin - 0.5), RULES.textScaleMin);
    assert.equal(clampScale(RULES.textScaleMax + 3), RULES.textScaleMax);
    const between = (RULES.textScaleMin + RULES.textScaleMax) / 2;
    assert.equal(clampScale(between), between);
    for (const broken of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.equal(clampScale(broken), RULES.textScaleMin);
    }
    assert.equal(planFirstPaint({ status: 'read', mirror: { ...MIRROR, scale: 40 } }).scale, RULES.textScaleMax);
  });
});
