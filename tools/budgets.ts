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
    status: 'pending',
    until: '1.2',
    why: "Needs the table of kinds and codecs (1.2): a year of one person's records and facts, encoded as stored.",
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
