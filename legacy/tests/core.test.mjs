/* Dependency-free unit, data-integrity, and behavioral parity tests for Health Director. */
import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { runSmoke } = require('./smoke.cjs');

/**
 * Loads a TypeScript source module natively in Node >=22.18/24, with an
 * in-memory esbuild fallback for Node 22.12–22.17 environments.
 */
async function loadTs(relativePath) {
  const targetUrl = new URL(relativePath, import.meta.url);
  try {
    return await import(targetUrl.href);
  } catch (err) {
    if (!err || err.code !== 'ERR_UNKNOWN_FILE_EXTENSION') throw err;
    const { build } = await import('esbuild');
    const result = await build({
      entryPoints: [fileURLToPath(targetUrl)],
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'neutral',
      target: 'es2022',
      logLevel: 'silent',
    });
    const code = result.outputFiles[0].text;
    const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
    return await import(dataUrl);
  }
}

const formatMod = await loadTs('../source/core/format.ts');
const storageMod = await loadTs('../source/core/storage.ts');
const stateMod = await loadTs('../source/core/state.ts');
const metricsMod = await loadTs('../source/core/metrics.ts');
const musclesMod = await loadTs('../source/data/muscles.ts');
const exercisesMod = await loadTs('../source/data/exercises.ts');
const standardsMod = await loadTs('../source/data/standards.ts');
const bodySvgMod = await loadTs('../source/data/body-svg.ts');
const quotesMod = await loadTs('../source/data/quotes.ts');
const bodyStdUiMod = await loadTs('../source/ui/body-standards.ts');

const { LB, U, K, iso, today, shift, esc, nice, fmt, tIdx, dayDate, weekKey, mmss } = formatMod;
const { KEY, createDefaultState, normalizeExercises, loadState, saveState, parseBackupState } =
  storageMod;
const { createAppRuntime, gOf, allLogs, wsOn } = stateMod;
const {
  agg,
  target,
  sug,
  streak,
  e1,
  stdAt,
  pct,
  pctG,
  dotsScore,
  formatPlates,
  parseQuickLog,
  matchQuickExercise,
} = metricsMod;
const {
  GROUPS,
  GROUP_NAMES,
  PARENT,
  PARENT_ENTRIES,
  PAR,
  LEG,
  METRICS,
  METRIC_KEYS,
  DN,
  isMuscleGroup,
  groupColor,
} = musclesMod;
const { LIB, LIBL } = exercisesMod;
const { STD, STDL, PC, LV, DOTS_COEFF, PULLUP_THRESHOLDS } = standardsMod;
const { REGS, R2G, NEU, FR, BK } = bodySvgMod;
const { QT } = quotesMod;
const { renderStd, stdExtra } = bodyStdUiMod;

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };
}

describe('format.ts — unit conversions U()/K() and formatting helpers', () => {
  it('preserves exact LB conversion factor 2.20462', () => {
    assert.equal(LB, 2.20462);
  });

  it('U() converts and rounds kg to 0.01 and lb to nearest 0.25', () => {
    assert.equal(U(0, 'kg'), 0);
    assert.equal(U(60, 'kg'), 60);
    assert.equal(U(62.555, 'kg'), 62.56);
    assert.equal(U(62.554, 'kg'), 62.55);
    assert.equal(U(-12.345, 'kg'), -12.34);

    assert.equal(U(0, 'lb'), 0);
    assert.equal(U(20, 'lb'), 44); // 20 * 2.20462 = 44.0924 -> 44.0
    assert.equal(U(60, 'lb'), 132.25); // 60 * 2.20462 = 132.2772 -> 132.25
    assert.equal(U(100, 'lb'), 220.5); // 100 * 2.20462 = 220.462 -> 220.5
    assert.equal(U(61.23, 'lb'), 135); // 61.23 * 2.20462 = 134.9888 -> 135.0
    assert.equal(U(102.06, 'lb'), 225); // 102.06 * 2.20462 = 225.0035 -> 225.0
    assert.equal(U(-12.7, 'lb'), -28); // -12.7 * 2.20462 = -27.9986 -> -28.0
  });

  it('K() passes kg through unchanged and converts lb to kg rounded to 0.01', () => {
    assert.equal(K(62.5, 'kg'), 62.5);
    assert.equal(K(62.125, 'kg'), 62.125);
    assert.equal(K(0, 'kg'), 0);

    assert.equal(K(0, 'lb'), 0);
    assert.equal(K(45, 'lb'), 20.41);
    assert.equal(K(135, 'lb'), 61.24);
    assert.equal(K(225, 'lb'), 102.06);
    assert.equal(K(315, 'lb'), 142.88);
  });

  it('U(K(v, "lb"), "lb") round-trips standard barbell plate loads cleanly', () => {
    for (const lb of [45, 95, 135, 185, 225, 275, 315, 405]) {
      assert.equal(U(K(lb, 'lb'), 'lb'), lb);
    }
  });

  it('esc(), fmt(), shift(), weekKey(), dayDate(), and mmss() match baseline rules', () => {
    assert.equal(
      esc('<script>"\'&'),
      '&lt;script&gt;&quot;&#39;&amp;',
    );
    assert.equal(fmt(0), '0');
    assert.equal(fmt(999), '999');
    assert.equal(fmt(999.6), '1000');
    assert.equal(fmt(1000), '1k');
    assert.equal(fmt(1250), '1.3k');
    assert.equal(fmt(2000), '2k');

    assert.equal(shift('2026-01-01', -1), '2025-12-31');
    assert.equal(shift('2024-02-28', 1), '2024-02-29');

    // 2026-11-30 is Monday; 2026-12-06 is Sunday; 2026-12-07 is next Monday.
    assert.equal(weekKey('2026-11-30'), '2026-11-30');
    assert.equal(weekKey('2026-12-01'), '2026-11-30');
    assert.equal(weekKey('2026-12-06'), '2026-11-30');
    assert.equal(weekKey('2026-12-07'), '2026-12-07');

    assert.equal(dayDate(tIdx()), today());
    assert.equal(typeof nice('2026-12-01'), 'string');
    assert.ok(nice('2026-12-01').includes('1'));
    assert.match(iso(new Date(2026, 11, 1)), /^\d{4}-\d{2}-\d{2}$/);

    assert.equal(mmss(0), '0:00');
    assert.equal(mmss(59_999), '0:59');
    assert.equal(mmss(65_000), '1:05');
    assert.equal(mmss(3_661_000), '1:01:01');
  });
});

describe('storage.ts & state.ts — persistence, backup validation, and legacy group normalization', () => {
  const hadLocalStorage = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prevDescriptor = hadLocalStorage
    ? Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    : undefined;

  function setMockStorage(storageImpl) {
    Object.defineProperty(globalThis, 'localStorage', {
      value: storageImpl,
      configurable: true,
      writable: true,
    });
  }

  beforeEach(() => {
    setMockStorage(createMemoryStorage());
  });

  afterEach(() => {
    if (hadLocalStorage && prevDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', prevDescriptor);
    } else {
      delete globalThis.localStorage;
    }
  });

  it('uses KEY="platelog.v1" and creates expected default state', () => {
    assert.equal(KEY, 'platelog.v1');
    assert.deepEqual(createDefaultState(), {
      ex: {},
      plan: {},
      body: [],
      unit: 'kg',
      rest: 90,
      theme: 'auto',
    });
  });

  it('loadState() returns defaults on missing, corrupt, non-object, or throwing storage', () => {
    assert.deepEqual(loadState(), createDefaultState());

    setMockStorage(createMemoryStorage({ [KEY]: '{corrupt-json' }));
    assert.deepEqual(loadState(), createDefaultState());

    for (const bad of ['null', '[1,2,3]', '"hello"', '42']) {
      setMockStorage(createMemoryStorage({ [KEY]: bad }));
      assert.deepEqual(loadState(), createDefaultState());
    }

    setMockStorage({
      getItem() {
        throw new Error('storage blocked');
      },
      setItem() {
        throw new Error('storage blocked');
      },
    });
    assert.deepEqual(loadState(), createDefaultState());
    assert.doesNotThrow(() => saveState(createDefaultState()));
  });

  it('loadState() and saveState() round-trip state and normalize legacy/library muscle groups', () => {
    const legacyPayload = {
      ex: {
        // Library exercises stored with stale/legacy groups normalize to LIBL groups
        'Bench Press': { g: 'Arms', logs: [{ d: '2026-11-30', w: 80, r: 5 }] },
        Squat: { g: 'Legs', logs: [{ d: '2026-11-30', w: 100, r: 5 }] },
        Plank: { g: 'Core', logs: [{ d: '2026-11-30', w: 0, r: 60 }] },
        // Custom exercises normalize via LEG ('Legs'->'Quads', 'Arms'->'Biceps', 'Core'->'Abs')
        'Custom Split Squat': { g: 'Legs', logs: [] },
        'Custom Preacher Cable': { g: 'Arms', logs: [] },
        'Custom Pallof Press': { g: 'Core', logs: [] },
        // Modern custom group and unknown group remain untouched
        'Custom Glute Med Kick': { g: 'Glutes', logs: [] },
        'Custom Mobility': { g: 'Mobility', logs: [] },
      },
      plan: null,
      body: null,
      unit: 'lb',
      rest: 120,
      theme: 'dark',
      sex: 'm',
      name: 'Alex',
    };

    setMockStorage(createMemoryStorage({ [KEY]: JSON.stringify(legacyPayload) }));
    const loaded = loadState();

    assert.equal(loaded.unit, 'lb');
    assert.equal(loaded.rest, 120);
    assert.equal(loaded.theme, 'dark');
    assert.equal(loaded.sex, 'm');
    assert.equal(loaded.name, 'Alex');
    assert.deepEqual(loaded.plan, {});
    assert.deepEqual(loaded.body, []);

    assert.equal(loaded.ex['Bench Press'].g, 'Chest');
    assert.equal(loaded.ex.Squat.g, 'Quads');
    assert.equal(loaded.ex.Plank.g, 'Abs');
    assert.equal(loaded.ex['Custom Split Squat'].g, 'Quads');
    assert.equal(loaded.ex['Custom Preacher Cable'].g, 'Biceps');
    assert.equal(loaded.ex['Custom Pallof Press'].g, 'Abs');
    assert.equal(loaded.ex['Custom Glute Med Kick'].g, 'Glutes');
    assert.equal(loaded.ex['Custom Mobility'].g, 'Mobility');

    loaded.name = 'Sam';
    saveState(loaded);
    const reloaded = loadState();
    assert.equal(reloaded.name, 'Sam');
    assert.equal(reloaded.ex['Custom Split Squat'].g, 'Quads');

    // Direct normalizeExercises guard on direct call
    const direct = {
      Deadlift: { g: 'Legs', logs: [] },
      'Custom Arms': { g: 'Arms', logs: [] },
    };
    normalizeExercises(direct);
    assert.equal(direct.Deadlift.g, 'Back');
    assert.equal(direct['Custom Arms'].g, 'Biceps');
  });

  it('parseBackupState() validates payload structure and fills missing defaults', () => {
    const valid = parseBackupState(
      JSON.stringify({
        ex: {
          'Bench Press': { g: 'Chest', logs: [{ d: '2026-12-01', w: 60, r: 8 }] },
        },
        unit: 'lb',
        name: 'Jordan',
      }),
    );
    assert.equal(valid.unit, 'lb');
    assert.equal(valid.rest, 90);
    assert.equal(valid.theme, 'auto');
    assert.deepEqual(valid.plan, {});
    assert.deepEqual(valid.body, []);
    assert.equal(valid.name, 'Jordan');

    assert.throws(() => parseBackupState('{bad json'));
    for (const invalid of [
      'null',
      '[]',
      '"text"',
      '123',
      '{}',
      '{"ex":null}',
      '{"ex":[]}',
      '{"ex":"bad"}',
    ]) {
      assert.throws(() => parseBackupState(invalid), `Expected parseBackupState to reject: ${invalid}`);
    }
  });

  it('state helpers createAppRuntime(), gOf(), allLogs(), and wsOn() behave accurately', () => {
    setMockStorage(
      createMemoryStorage({
        [KEY]: JSON.stringify({
          ex: {
            'Custom Press': { g: 'Shoulders', logs: [{ d: '2026-11-29', w: 40, r: 8 }] },
          },
        }),
      }),
    );
    const rt = createAppRuntime();
    assert.deepEqual(rt.NAMES, ['Custom Press']);
    assert.equal(gOf(rt.S, 'Custom Press'), 'Shoulders');
    assert.equal(gOf(rt.S, 'Bench Press'), 'Chest');
    assert.equal(gOf(rt.S, 'Unknown Exercise'), '');
    assert.equal(allLogs(rt.S).length, 1);

    assert.equal(wsOn(rt.S), false);
    rt.S.ws = { d: today(), start: Date.now() - 60_000 };
    assert.equal(wsOn(rt.S), true);
    rt.S.ws.end = Date.now();
    assert.equal(wsOn(rt.S), false);
    rt.S.ws = { d: shift(today(), -1), start: Date.now() - 86_400_000 };
    assert.equal(wsOn(rt.S), false);
  });
});

describe('metrics.ts — agg(), target(), sug(), and streak()', () => {
  it('agg() excludes warm-ups, computes top/vol/Epley orm, and sorts chronologically', () => {
    assert.deepEqual(agg([]), []);

    const logs = [
      { d: '2026-11-28', w: 90, r: 5 },
      { d: '2026-11-28', w: 100, r: 3, wu: 1 }, // warm-up excluded even if heavier
      { d: '2026-11-25', w: 50, r: 10, wu: 1 }, // warm-up only day excluded
      { d: '2026-11-26', w: 80, r: 10 }, // orm = 80 * (1 + 10/30) = 106.666...
      { d: '2026-11-26', w: 85, r: 6 }, // orm = 85 * (1 + 6/30) = 102
      { d: '2026-11-29', w: 0, r: 15 }, // bodyweight working set (>12 reps included in agg)
    ];

    const res = agg(logs);
    assert.equal(res.length, 3);
    assert.deepEqual(
      res.map((p) => p.d),
      ['2026-11-26', '2026-11-28', '2026-11-29'],
    );

    assert.equal(res[0].top, 85);
    assert.equal(res[0].vol, 80 * 10 + 85 * 6);
    assert.ok(Math.abs(res[0].orm - 80 * (1 + 10 / 30)) < 1e-12);

    assert.equal(res[1].top, 90);
    assert.equal(res[1].vol, 450);
    assert.ok(Math.abs(res[1].orm - 90 * (1 + 5 / 30)) < 1e-12);

    assert.deepEqual(res[2], { d: '2026-11-29', top: 0, vol: 0, orm: 0 });
  });

  it('target() and sug() apply +1 rep under 10 reps and +2.5 kg / +5 lb -> 8 reps at >=10 reps', () => {
    // Empty or warm-up only
    const emptyEx = { g: 'Chest', logs: [{ d: '2026-11-25', w: 60, r: 12, wu: 1 }] };
    assert.equal(target(emptyEx, 'kg'), '');
    assert.deepEqual(sug(undefined, 'kg', '2026-12-01'), [20, 8]);
    assert.deepEqual(sug(emptyEx, 'lb', '2026-12-01'), [45, 8]);

    // Below 10 reps on top weight -> +1 rep (lighter high-rep back-off set does not trigger bump)
    const belowTen = {
      g: 'Chest',
      logs: [
        { d: '2026-11-28', w: 60, r: 8 },
        { d: '2026-11-28', w: 50, r: 14 },
        { d: '2026-11-28', w: 60, r: 9 },
      ],
    };
    assert.equal(target(belowTen, 'kg'), '60 kg × 10');
    assert.deepEqual(sug(belowTen, 'kg', '2026-12-01'), [60, 10]);

    // At 10 reps in kg -> +2.5 kg and 8 reps
    const hitTenKg = {
      g: 'Chest',
      logs: [{ d: '2026-11-28', w: 60, r: 10 }],
    };
    assert.equal(target(hitTenKg, 'kg'), '62.5 kg × 8');
    assert.deepEqual(sug(hitTenKg, 'kg', '2026-12-01'), [62.5, 8]);

    // Above 10 reps in lb -> +5 lb and 8 reps
    const hitTwelveLb = {
      g: 'Quads',
      logs: [{ d: '2026-11-28', w: K(135, 'lb'), r: 12 }],
    };
    assert.equal(target(hitTwelveLb, 'lb'), '140 lb × 8');
    assert.deepEqual(sug(hitTwelveLb, 'lb', '2026-12-01'), [140, 8]);

    // sug() excludes sets logged on td, while target() uses all working sets including td
    const withToday = {
      g: 'Chest',
      logs: [
        { d: '2026-11-28', w: 60, r: 8 },
        { d: '2026-12-01', w: 60, r: 10 },
      ],
    };
    assert.equal(target(withToday, 'kg'), '62.5 kg × 8');
    assert.deepEqual(sug(withToday, 'kg', '2026-12-01'), [60, 9]);
  });

  it('streak() counts consecutive active weeks with warm-up exclusion and current-week grace', () => {
    const td = '2026-12-01'; // Tuesday of week 2026-11-30
    assert.equal(streak([], td), 0);
    assert.equal(streak([{ d: td, w: 40, r: 8, wu: 1 }], td), 0);

    // Current week + 2 prior weeks = 3 weeks
    assert.equal(
      streak(
        [
          { d: '2026-12-01', w: 60, r: 8 },
          { d: '2026-11-30', w: 60, r: 8 }, // same week shouldn't double count
          { d: '2026-11-25', w: 60, r: 8 }, // week of 2026-11-23
          { d: '2026-11-18', w: 60, r: 8 }, // week of 2026-11-16
        ],
        td,
      ),
      3,
    );

    // No log this week yet, but logged last week and week before = 2 weeks
    assert.equal(
      streak(
        [
          { d: '2026-11-29', w: 60, r: 8 }, // Sunday of week 2026-11-23
          { d: '2026-11-22', w: 60, r: 8 }, // Sunday of week 2026-11-16
        ],
        td,
      ),
      2,
    );

    // Gap of a full week (neither this week nor last week) breaks streak
    assert.equal(streak([{ d: '2026-11-22', w: 60, r: 8 }], td), 0);

    // Earlier gap stops count at the break
    assert.equal(
      streak(
        [
          { d: '2026-12-01', w: 60, r: 8 }, // 2026-11-30
          { d: '2026-11-24', w: 60, r: 8 }, // 2026-11-23
          // gap on 2026-11-16
          { d: '2026-11-10', w: 60, r: 8 }, // 2026-11-09
        ],
        td,
      ),
      2,
    );

    // Year boundary: 2025-12-29 (Mon) and 2026-01-05 (Mon)
    assert.equal(
      streak(
        [
          { d: '2026-01-07', w: 60, r: 8 },
          { d: '2025-12-31', w: 60, r: 8 },
        ],
        '2026-01-08',
      ),
      2,
    );
  });
});

describe('metrics.ts & body-standards.ts — e1(), stdAt(), pct(), pctG(), dotsScore(), Pull-up standards', () => {
  it('e1() applies Epley formula to working sets <= 12 reps only', () => {
    assert.equal(e1(undefined), 0);
    assert.equal(e1({ g: 'Chest', logs: [{ d: '2026-12-01', w: 120, r: 5, wu: 1 }] }), 0);
    assert.equal(e1({ g: 'Chest', logs: [{ d: '2026-12-01', w: 100, r: 13 }] }), 0);

    const ex = {
      g: 'Chest',
      logs: [
        { d: '2026-12-01', w: 100, r: 12 }, // 100 * (1 + 12/30) = 140
        { d: '2026-12-01', w: 135, r: 1 }, // 135 * (1 + 1/30) = 139.5
        { d: '2026-12-01', w: 110, r: 15 }, // excluded (> 12 reps)
        { d: '2026-12-01', w: 200, r: 5, wu: 1 }, // excluded (warm-up)
      ],
    };
    assert.ok(Math.abs(e1(ex) - 140) < 1e-12);
  });

  it('stdAt() clamps outside table bounds and linearly interpolates between body weights', () => {
    assert.deepEqual(stdAt([], 80), [0, 0, 0, 0, 0]);
    // Below min BW (50 kg)
    assert.deepEqual(stdAt(STD.bench.m, 40), [27, 41, 58, 78, 101]);
    assert.deepEqual(stdAt(STD.bench.m, 50), [27, 41, 58, 78, 101]);
    // Exact row (80 kg)
    assert.deepEqual(stdAt(STD.bench.m, 80), [56, 75, 98, 124, 151]);
    // Midpoint between 70 kg [47,64,85,110,136] and 80 kg [56,75,98,124,151]
    assert.deepEqual(stdAt(STD.bench.m, 75), [51.5, 69.5, 91.5, 117, 143.5]);
    // Above max BW (140 kg)
    assert.deepEqual(stdAt(STD.bench.m, 165), [104, 129, 158, 191, 225]);
  });

  it('pct() and pctG() interpolate across PC=[5,20,50,80,95] and handle negative Pull-up thresholds', () => {
    const levels = [50, 75, 100, 125, 150];
    assert.equal(pct(0, levels), 0);
    assert.equal(pct(-10, levels), 0);
    assert.equal(pct(25, levels), 2.5);
    assert.equal(pct(50, levels), 5);
    assert.equal(pct(62.5, levels), 12.5);
    assert.equal(pct(75, levels), 20);
    assert.equal(pct(87.5, levels), 35);
    assert.equal(pct(100, levels), 50);
    assert.equal(pct(112.5, levels), 65);
    assert.equal(pct(125, levels), 80);
    assert.equal(pct(137.5, levels), 87.5);
    assert.equal(pct(150, levels), 95);
    assert.equal(pct(162.5, levels), 97);
    assert.equal(pct(250, levels), 99);

    // pctG supports negative Beginner/Novice thresholds (Pull-up)
    const mPull = PULLUP_THRESHOLDS.m; // [-12.7, 8.2, 34, 62.6, 93.4]
    assert.equal(pctG(-40, mPull), 0);
    assert.equal(pctG(mPull[0], mPull), 5);
    const halfStepBelow = mPull[0] - (mPull[1] - mPull[0]) / 2;
    assert.ok(Math.abs(pctG(halfStepBelow, mPull) - 2.5) < 1e-12);
    // Bodyweight-only (0 added weight) for male: 5 + 15 * (0 - (-12.7)) / (8.2 - (-12.7))
    const bwZeroMale = 5 + (15 * 12.7) / 20.9;
    assert.ok(Math.abs(pctG(0, mPull) - bwZeroMale) < 1e-12);

    const fPull = PULLUP_THRESHOLDS.f; // [-21.8, -7.7, 10, 29.5, 50.8]
    assert.equal(pctG(fPull[0], fPull), 5);
    assert.equal(pctG(fPull[1], fPull), 20);
    assert.equal(pctG(fPull[2], fPull), 50);
    assert.equal(pctG(100, fPull), 99);
  });

  it('dotsScore() matches official male and female polynomial coefficients', () => {
    const manualDots = (totalKg, bwKg, coeff) => {
      const dn =
        coeff[0] +
        coeff[1] * bwKg +
        coeff[2] * bwKg ** 2 +
        coeff[3] * bwKg ** 3 +
        coeff[4] * bwKg ** 4;
      return Math.round((totalKg * 500) / dn);
    };

    assert.equal(dotsScore(500, 80, 'm'), manualDots(500, 80, DOTS_COEFF.m));
    assert.equal(dotsScore(500, 80, 'm'), 345);

    assert.equal(dotsScore(350, 60, 'f'), manualDots(350, 60, DOTS_COEFF.f));
    assert.equal(dotsScore(350, 60, 'f'), 388);

    // Distinct sex curves for identical total & bodyweight
    assert.ok(dotsScore(400, 75, 'f') > dotsScore(400, 75, 'm'));
  });

  it('renderStd() & stdExtra() compute DOTS Total and Pull-up added-weight Epley correctly', () => {
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = hadDoc ? Object.getOwnPropertyDescriptor(globalThis, 'document') : undefined;

    const fakeFooter = {
      beforeHtml: '',
      insertAdjacentHTML(pos, html) {
        if (pos === 'beforebegin') this.beforeHtml += html;
      },
    };
    const stdContainer = {
      innerHTML: '',
      querySelector(sel) {
        return sel === 'p:last-of-type' ? fakeFooter : null;
      },
    };
    Object.defineProperty(globalThis, 'document', {
      value: {
        getElementById(id) {
          return id === 'std' ? stdContainer : null;
        },
      },
      configurable: true,
      writable: true,
    });

    try {
      const rt = createAppRuntime();
      rt.S.sex = 'm';
      rt.S.unit = 'kg';
      rt.S.body = [{ d: '2026-12-01', bw: 80 }];
      rt.S.ex = {
        Squat: { g: 'Quads', logs: [{ d: '2026-12-01', w: 150, r: 1 }] }, // 155
        'Bench Press': { g: 'Chest', logs: [{ d: '2026-12-01', w: 120, r: 1 }] }, // 124
        Deadlift: { g: 'Back', logs: [{ d: '2026-12-01', w: 210, r: 1 }] }, // 217
        'Pull-up': {
          g: 'Back',
          logs: [
            { d: '2026-12-01', w: 0, r: 10 }, // (80+0)*(1+10/30)-80 = 26.666... kg added
            { d: '2026-12-01', w: 50, r: 5, wu: 1 }, // excluded warm-up
            { d: '2026-12-01', w: 20, r: 15 }, // excluded > 12 reps
          ],
        },
      };

      renderStd(rt);

      const expectedTotal =
        e1(rt.S.ex.Squat) + e1(rt.S.ex['Bench Press']) + e1(rt.S.ex.Deadlift);
      const expectedDots = dotsScore(expectedTotal, 80, 'm');
      assert.ok(fakeFooter.beforeHtml.includes(`<b>DOTS ${expectedDots}</b>`));
      assert.ok(fakeFooter.beforeHtml.includes(`${U(expectedTotal, 'kg')} kg est.`));
      assert.ok(fakeFooter.beforeHtml.includes('+26.67 kg added, est. 1RM'));
      assert.ok(fakeFooter.beforeHtml.includes('<b>Novice</b>'));

      // Negative added-weight Pull-up (assisted) for female and missing Squat omits Total
      fakeFooter.beforeHtml = '';
      rt.S.sex = 'f';
      delete rt.S.ex.Squat;
      rt.S.ex['Pull-up'].logs = [{ d: '2026-12-01', w: -20, r: 5 }]; // (80-20)*(1+5/30)-80 = -10 kg
      stdExtra(rt);
      assert.ok(!fakeFooter.beforeHtml.includes('DOTS'));
      assert.ok(fakeFooter.beforeHtml.includes('-10 kg added, est. 1RM'));
      assert.ok(fakeFooter.beforeHtml.includes('<b>Beginner</b>'));
    } finally {
      if (hadDoc && prevDoc) {
        Object.defineProperty(globalThis, 'document', prevDoc);
      } else {
        delete globalThis.document;
      }
    }
  });
});

describe('metrics.ts — formatPlates(), parseQuickLog(), and matchQuickExercise()', () => {
  it('formatPlates() handles kg (20 kg bar) and lb (45 lb bar) loads and remainders', () => {
    assert.equal(formatPlates(0, 'kg'), '');
    assert.equal(formatPlates(-10, 'lb'), '');
    assert.equal(formatPlates(Number.NaN, 'kg'), '');

    assert.equal(formatPlates(15, 'kg'), 'Just the bar (20 kg)');
    assert.equal(formatPlates(20, 'kg'), 'Just the bar (20 kg)');
    assert.equal(formatPlates(60, 'kg'), 'Per side: 20, on a 20 kg bar');
    assert.equal(formatPlates(100, 'kg'), 'Per side: 25 + 15, on a 20 kg bar');
    assert.equal(formatPlates(22.5, 'kg'), 'Per side: 1.25, on a 20 kg bar');
    assert.equal(formatPlates(67.5, 'kg'), 'Per side: 20 + 2.5 + 1.25, on a 20 kg bar');
    assert.equal(formatPlates(61, 'kg'), 'Per side: 20 (+0.50 short), on a 20 kg bar');

    assert.equal(formatPlates(30, 'lb'), 'Just the bar (45 lb)');
    assert.equal(formatPlates(45, 'lb'), 'Just the bar (45 lb)');
    assert.equal(formatPlates(135, 'lb'), 'Per side: 45, on a 45 lb bar');
    assert.equal(formatPlates(185, 'lb'), 'Per side: 45 + 25, on a 45 lb bar');
    assert.equal(formatPlates(225, 'lb'), 'Per side: 45 + 45, on a 45 lb bar');
    assert.equal(formatPlates(50, 'lb'), 'Per side: 2.5, on a 45 lb bar');
    assert.equal(formatPlates(137, 'lb'), 'Per side: 45 (+1.00 short), on a 45 lb bar');
  });

  it('parseQuickLog() parses flexible quick-log strings and rejects invalid syntax', () => {
    assert.deepEqual(parseQuickLog('bench 60 x 8'), {
      query: 'bench',
      weight: 60,
      reps: 8,
      sets: 1,
    });
    assert.deepEqual(parseQuickLog('  Squat 100kg × 5 x 3 '), {
      query: 'Squat',
      weight: 100,
      reps: 5,
      sets: 3,
    });
    assert.deepEqual(parseQuickLog('deadlift 225 lbs for 5 sets 2'), {
      query: 'deadlift',
      weight: 225,
      reps: 5,
      sets: 2,
    });
    assert.deepEqual(parseQuickLog('ohp 42.5lb by 10'), {
      query: 'ohp',
      weight: 42.5,
      reps: 10,
      sets: 1,
    });
    assert.deepEqual(parseQuickLog('curl 15 × 12 × 4'), {
      query: 'curl',
      weight: 15,
      reps: 12,
      sets: 4,
    });

    for (const invalid of ['', '   ', 'bench', 'bench 60', '60 x 8', 'bench -5 x 8', 'bench 60 x']) {
      assert.equal(parseQuickLog(invalid), null);
    }
  });

  it('matchQuickExercise() prioritizes exact, then substring, then multi-word token matches', () => {
    const candidates = LIBL.map(([name]) => name);

    assert.equal(matchQuickExercise('Dip', candidates), 'Dip');
    assert.equal(matchQuickExercise('dip', candidates), 'Dip');
    assert.equal(matchQuickExercise('squat', candidates), 'Squat');
    assert.equal(matchQuickExercise('bench', candidates), 'Bench Press');
    assert.equal(matchQuickExercise('press incline dumbbell', candidates), 'Incline Dumbbell Press');
    assert.equal(matchQuickExercise('nonexistent xyz', candidates), undefined);
  });
});

describe('data integrity — LIB, LIBL, GROUPS, STD, NEU, FR, BK, REGS, R2G, QT', () => {
  it('GROUPS, GROUP_NAMES, PARENT, PAR, LEG, METRICS, and DN are complete and consistent', () => {
    assert.equal(GROUP_NAMES.length, 12);
    assert.deepEqual(Object.keys(GROUPS), [...GROUP_NAMES]);
    for (const group of GROUP_NAMES) {
      assert.match(GROUPS[group], /^#[0-9a-f]{6}$/i);
      assert.equal(isMuscleGroup(group), true);
      assert.equal(groupColor(group), GROUPS[group]);
    }
    assert.equal(isMuscleGroup('Legs'), false);
    assert.equal(groupColor('Unknown'), '#6d5efc');

    const parentGroups = Object.values(PARENT).flat();
    assert.equal(parentGroups.length, 12);
    assert.equal(new Set(parentGroups).size, 12);
    assert.deepEqual(new Set(parentGroups), new Set(GROUP_NAMES));
    assert.equal(PARENT_ENTRIES.length, 3);

    for (const [parent, children] of Object.entries(PARENT)) {
      for (const child of children) {
        assert.equal(PAR[child], parent);
      }
    }

    assert.deepEqual(LEG, { Legs: 'Quads', Arms: 'Biceps', Core: 'Abs' });
    assert.deepEqual(METRICS, { top: 'Weight', vol: 'Volume', orm: 'Est. 1RM' });
    assert.deepEqual(METRIC_KEYS, ['top', 'vol', 'orm']);
    assert.deepEqual(DN, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });

  it('LIB and LIBL cover all 12 muscle groups with unique non-empty exercise names', () => {
    assert.deepEqual(new Set(Object.keys(LIB)), new Set(GROUP_NAMES));

    const expectedPairs = [];
    for (const [group, csv] of Object.entries(LIB)) {
      const names = csv.split(',');
      assert.ok(names.length >= 3, `${group} should have at least 3 exercises`);
      for (const name of names) {
        assert.ok(name.length > 0 && name === name.trim());
        expectedPairs.push([name, group]);
      }
    }

    assert.equal(LIBL.length, expectedPairs.length);
    assert.equal(new Set(LIBL.map(([n]) => n)).size, LIBL.length);
    for (const [name, group] of LIBL) {
      assert.equal(isMuscleGroup(group), true);
      assert.ok(LIB[group].split(',').includes(name));
    }
  });

  it('STD, STDL, PC, LV, DOTS_COEFF, and PULLUP_THRESHOLDS satisfy strict monotonicity and schema invariants', () => {
    assert.deepEqual(PC, [5, 20, 50, 80, 95]);
    assert.deepEqual(LV, ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite']);
    assert.deepEqual(
      STDL.map(([k]) => k),
      ['bench', 'squat', 'dl', 'ohp'],
    );

    for (const [key, , exName] of STDL) {
      assert.ok(LIBL.some(([n]) => n === exName), `${exName} must exist in LIBL`);
      for (const sex of ['m', 'f']) {
        const rows = STD[key][sex];
        assert.ok(rows.length >= 7);
        let prevBw = 0;
        for (const row of rows) {
          assert.equal(row.length, 6);
          assert.ok(row[0] > prevBw, `${key}.${sex} bw ${row[0]} must increase strictly`);
          prevBw = row[0];
          assert.ok(row[1] > 0, `${key}.${sex}@${row[0]} beginner level must be positive`);
          for (let i = 2; i < row.length; i++) {
            assert.ok(row[i] > row[i - 1], `${key}.${sex}@${row[0]} levels must increase strictly`);
          }
        }
      }
    }

    for (const sex of ['m', 'f']) {
      assert.equal(DOTS_COEFF[sex].length, 5);
      const pulls = PULLUP_THRESHOLDS[sex];
      assert.equal(pulls.length, 5);
      for (let i = 1; i < pulls.length; i++) {
        assert.ok(pulls[i] > pulls[i - 1], `PULLUP_THRESHOLDS.${sex} must increase strictly`);
      }
    }
  });

  it('REGS, R2G, NEU, FR, BK, and QT satisfy SVG/region mapping and quote invariants', () => {
    assert.deepEqual(new Set(Object.keys(REGS)), new Set(GROUP_NAMES));
    assert.equal(Object.keys(R2G).length, 12);

    for (const group of GROUP_NAMES) {
      const regions = REGS[group];
      assert.equal(regions.length, 1);
      assert.equal(R2G[regions[0]], group);
    }

    assert.ok(NEU.length > 0);
    for (const shape of NEU) {
      assert.match(shape, /^(?:path|rect)\s+/);
      assert.ok(!shape.includes('NaN'));
    }

    const frontRegions = new Set();
    const backRegions = new Set();
    for (const [region, shape] of FR) {
      assert.ok(Object.hasOwn(R2G, region), `FR region ${region} missing in R2G`);
      assert.match(shape, /^(?:path|rect)\s+/);
      assert.ok(!shape.includes('NaN'));
      frontRegions.add(region);
    }
    for (const [region, shape] of BK) {
      assert.ok(Object.hasOwn(R2G, region), `BK region ${region} missing in R2G`);
      assert.match(shape, /^(?:path|rect)\s+/);
      assert.ok(!shape.includes('NaN'));
      backRegions.add(region);
    }

    const allSvgRegions = new Set([...frontRegions, ...backRegions]);
    assert.deepEqual(allSvgRegions, new Set(Object.keys(R2G)));

    assert.ok(QT.length >= 10);
    for (const [quote, author] of QT) {
      assert.ok(typeof quote === 'string' && quote.trim().length > 0);
      assert.ok(typeof author === 'string' && author.trim().length > 0);
    }
  });
});

describe('smoke.cjs — negative guardrails against bundle regressions', () => {
  const indexHtml = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'),
    'utf8',
  );

  it('rejects broken HTML/JS invariants when mutated', () => {
    assert.throws(() => runSmoke(indexHtml.replace("KEY='platelog.v1'", "KEY='other'")));
    assert.throws(() => runSmoke(indexHtml.replace('<title>Health Director</title>', '<title>Wrong</title>')));
    assert.throws(() => runSmoke(indexHtml.replace('id="p-body"', 'id="p-today"')));
    assert.throws(() => runSmoke(indexHtml.replace('<script>\n', '<script>\nimport x from "./y.ts";\n')));
    assert.throws(() => runSmoke(indexHtml.replace('<script>\n', '<script>\ninterface BadLeak { a: number }\n')));
    assert.throws(() => runSmoke(indexHtml.replace('<script>', '<script></script><script>')));
  });
});
