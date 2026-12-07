import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isProfileId, type ProfileId } from '../domain/profile-id.ts';
import type { StartupMirror } from '../domain/startup-mirror.ts';
import { MIRROR_STATUSES } from '../domain/startup-mirror.ts';
import { clampScale, firstRunPaint, planFirstPaint, stepScale } from './first-paint.ts';
import { RULES } from './rules.ts';

/** A profile id for a test, checked as the app checks one. */
function profileId(text: string): ProfileId {
  if (!isProfileId(text)) throw new Error(`Not a profile id: ${text}`);
  return text;
}

const MIRROR: StartupMirror = {
  v: 1,
  theme: 'dark',
  lang: 'hi',
  scale: 1.375,
  presentation: 'simple',
  profile: profileId('prof_maa_miw2k7c0_3f9c2b1e'),
};

describe('the first paint', () => {
  it('follows a usable mirror exactly', () => {
    assert.deepEqual(planFirstPaint({ status: 'read', mirror: MIRROR }), {
      lang: 'hi',
      theme: 'dark',
      scale: 1.375,
      presentation: 'simple',
      profileScope: 'prof_maa_miw2k7c0_3f9c2b1e',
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

describe('stepping the text size', () => {
  const step = RULES.textScaleStep;

  it('moves one step at a time, and stops at the bounds', () => {
    assert.equal(stepScale(RULES.textScaleMin, 1), RULES.textScaleMin + step);
    assert.equal(stepScale(RULES.textScaleMin, -1), RULES.textScaleMin);
    assert.equal(stepScale(RULES.textScaleMax, 1), RULES.textScaleMax);
    assert.equal(stepScale(RULES.textScaleMax, -1), RULES.textScaleMax - step);
  });

  it('comes back where it started, from every step', () => {
    for (let scale: number = RULES.textScaleMin; scale < RULES.textScaleMax; scale += step) {
      assert.equal(stepScale(stepScale(scale, 1), -1), scale, String(scale));
    }
  });

  it("lands on Simple's size, and spans the bounds in whole steps", () => {
    let scale: number = RULES.textScaleMin;
    const seen: number[] = [];
    while (scale < RULES.textScaleMax) {
      scale = stepScale(scale, 1);
      seen.push(scale);
    }
    assert.ok(seen.includes(RULES.simpleScale));
    assert.equal(seen.length, (RULES.textScaleMax - RULES.textScaleMin) / step);
  });

  it('moves a size between steps to the next step either way', () => {
    const between = RULES.textScaleMin + step / 2;
    assert.equal(stepScale(between, 1), RULES.textScaleMin + step);
    assert.equal(stepScale(between, -1), RULES.textScaleMin);
  });
});
