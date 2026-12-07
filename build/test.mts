/**
 * Runs every test: each *.test.ts beside the code it tests, and the repository-wide tests in tests/.
 * The time zone is pinned to India's, where every date in the app is a local day (BUILD §3).
 */

import { spawnSync } from 'node:child_process';
import { ROOT, TEST_FILE, listFirstPartyFiles } from '../tools/repo.ts';

const files = listFirstPartyFiles().filter((file) => TEST_FILE.test(file) && !file.startsWith('legacy/'));
if (files.length === 0) {
  console.error('No test files found.');
  process.exit(1);
}

const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...files], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, TZ: 'Asia/Kolkata' },
});
if (result.error !== undefined) throw result.error;
process.exit(result.status ?? 1);
