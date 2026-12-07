/**
 * Runs every test: each *.test.ts beside the code it tests, and the repository-wide tests in tests/.
 * The time zone is pinned to India's, where every date in the app is a local day (BUILD §3).
 *
 * The tests that time the app in a browser (the budget harness names them: `in-browser` measurements)
 * run alone, after the rest, so other tests running beside them do not compete for the CPU and the
 * time measured is the app's own.
 */

import { spawnSync } from 'node:child_process';
import { MEASUREMENTS } from '../tools/budgets.ts';
import { ROOT, TEST_FILE, listFirstPartyFiles } from '../tools/repo.ts';

const files = listFirstPartyFiles().filter((file) => TEST_FILE.test(file) && !file.startsWith('legacy/'));
if (files.length === 0) {
  console.error('No test files found.');
  process.exit(1);
}
const timed = Object.values(MEASUREMENTS).flatMap((measurement) => (measurement.status === 'in-browser' ? [measurement.by] : []));
for (const file of timed) {
  if (!files.includes(file)) {
    console.error(`The budget harness names ${file}, which is not a test file here.`);
    process.exit(1);
  }
}

function run(group: readonly string[]): number {
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...group], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, TZ: 'Asia/Kolkata' },
  });
  if (result.error !== undefined) throw result.error;
  return result.status ?? 1;
}

const rest = run(files.filter((file) => !timed.includes(file)));
const alone = timed.length === 0 ? 0 : run(timed);
process.exit(rest !== 0 ? rest : alone);
