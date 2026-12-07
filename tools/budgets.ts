/**
 * The budget harness (BUILD §3, "Each budget has a test"). Every budget in
 * `contracts/performance-budgets.ts` must say here how it is measured, or which package brings
 * what it measures; the type below makes a missing budget a compile error. `tests/budgets.test.ts`
 * runs the measurements and fails any that are over.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PERFORMANCE_BUDGETS, type Budget, type BudgetId } from '../contracts/performance-budgets.ts';
import { makeDeviceId } from '../source/domain/device-id.ts';
import { stampRev } from '../source/domain/envelope.ts';
import { readKind, type AnyKind } from '../source/domain/kinds.ts';
import { dayText, instantText } from '../source/domain/time.ts';
import { NOTE, TALLY } from '../tests/fixtures/kinds.ts';
import { Seeded } from '../tests/fixtures/random.ts';
import { buildApp } from './build-app.ts';
import { makeScratchDir } from './repo.ts';

export type Measurement =
  | { readonly status: 'measured'; readonly how: string; readonly measure: () => Promise<number> }
  | { readonly status: 'pending'; readonly until: string; readonly why: string };

/** The compressed size of what must arrive before the app can show (gzip at its default level). */
export async function measureShellCompressed(): Promise<number> {
  const scratch = makeScratchDir('budget-shell');
  try {
    const built = await buildApp({ outDir: path.join(scratch, 'out') });
    return built.shell
      .map((file) => zlib.gzipSync(fs.readFileSync(path.join(built.outDir, file))).byteLength)
      .reduce((sum, bytes) => sum + bytes, 0);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

/** A heavy year for one person (BUILD §3's "one person's data after a year"). */
export const HEAVY_YEAR = { days: 366, factsPerDay: 30, records: 400, settings: 5 } as const;

function uuidFrom(random: Seeded): string {
  const hex = (count: number): string => Array.from({ length: count }, () => random.int(0, 15).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${random.pick(['8', '9', 'a', 'b'])}${hex(3)}-${hex(12)}`;
}

/** The bytes one stored entry costs: its value as JSON, and the keys of the indexes that hold it. */
function storedBytes(kind: AnyKind, raw: Readonly<Record<string, unknown>>, indexKeys: readonly string[]): number {
  const reading = readKind(kind, raw);
  if (reading.status !== 'read') throw new Error(`The stand-in ${kind.kind} does not pass its codec.`);
  const keys = indexKeys.reduce((sum, key) => sum + Buffer.byteLength(key, 'utf8'), 0);
  return Buffer.byteLength(JSON.stringify(reading.entry), 'utf8') + keys;
}

/**
 * One person's data after a heavy year, as the write path stores it: every entry built with its full
 * envelope (a version 4 id, a moment, a version vector keyed by a real-length device id, a fact's day)
 * and checked by its kind's codec, measured as JSON, with the keys of the indexes that hold it. The
 * kinds are stand-ins (the real ones arrive with packages 1.5–1.6 and phase 2), sized like them: each
 * fact keeps an occurrence (`<item id>:<day>:<slot>`), each record has a hundred characters of text.
 */
export function measurePersonYear(): Promise<number> {
  const random = new Seeded(2026);
  const start = Temporal.Instant.from('2026-01-01T00:30:00Z');
  const device = makeDeviceId({ type: 'android', browser: 'chrome' }, start, '0a1b2c3d');
  let bytes = 0;
  let counter = 1;
  for (let index = 0; index < HEAVY_YEAR.records; index += 1) {
    counter += 1;
    const at = start.add({ minutes: index * 7 });
    const raw = { id: uuidFrom(random), kind: NOTE.kind, v: 1, at: instantText(at), rev: stampRev(null, device, counter), text: random.text(100, 100) };
    bytes += storedBytes(NOTE, raw, [NOTE.kind]);
  }
  for (let day = 0; day < HEAVY_YEAR.days; day += 1) {
    counter += 1;
    for (let fact = 0; fact < HEAVY_YEAR.factsPerDay; fact += 1) {
      const at = start.add({ hours: day * 24, minutes: fact * 20 });
      const dayKey = dayText(at.toZonedDateTimeISO('Asia/Kolkata').toPlainDate());
      const occ = `${uuidFrom(random)}:${dayKey}:dinner`;
      const raw = {
        id: uuidFrom(random),
        kind: TALLY.kind,
        v: 1,
        at: instantText(at),
        rev: stampRev(null, device, counter),
        day: dayKey,
        count: random.int(0, 1000),
        occ,
      };
      bytes += storedBytes(TALLY, raw, [dayKey, `${TALLY.kind}${dayKey}`, occ]);
    }
  }
  bytes += HEAVY_YEAR.settings * 200;
  return Promise.resolve(bytes);
}

export const MEASUREMENTS: { readonly [K in BudgetId]: Measurement } = {
  startOffline: {
    status: 'pending',
    until: '1.7',
    why:
      'Needs a usable Today (1.6) and the service worker for offline start (1.7). Measured then in Chromium ' +
      'with Playwright, from a warm cache, with the CPU slowed to a phone.',
  },
  tapResponse: {
    status: 'pending',
    until: '1.3',
    why: 'The first controls arrive with first run (1.3). Measured in Chromium with Playwright, tap to next frame.',
  },
  yearOfFacts: {
    status: 'pending',
    until: '1.5',
    why: 'The first working-out of facts is the training core (1.5): a year of logged sets through its metrics.',
  },
  shellCompressed: {
    status: 'measured',
    how: 'Build into a scratch folder; gzip the page, its stylesheet, the entry and its static imports; add them up.',
    measure: measureShellCompressed,
  },
  personYear: {
    status: 'measured',
    how:
      `A heavy year: ${String(HEAVY_YEAR.factsPerDay)} facts a day for ${String(HEAVY_YEAR.days)} days, each keeping an occurrence, and ` +
      `${String(HEAVY_YEAR.records)} records, built with the full envelope and checked by their kinds' codecs, as JSON with their index keys. ` +
      'Stand-in kinds until the real ones arrive (1.5–1.6, phase 2), which re-measure it.',
    measure: measurePersonYear,
  },
};

export function budgetIds(): BudgetId[] {
  return Object.keys(PERFORMANCE_BUDGETS).filter((key): key is BudgetId => key in PERFORMANCE_BUDGETS);
}

export interface Verdict {
  readonly within: boolean;
  readonly value: number;
  readonly limit: number;
  readonly headroom: number;
}

/** Judges a measured value against its budget. A value equal to the limit is within it. */
export function judge(budget: Pick<Budget, 'limit'>, value: number): Verdict {
  return {
    within: Number.isFinite(value) && value >= 0 && value <= budget.limit,
    value,
    limit: budget.limit,
    headroom: budget.limit - value,
  };
}
