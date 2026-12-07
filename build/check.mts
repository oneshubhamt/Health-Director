/**
 * npm run check: every gate, in order, stopping at the first that fails (BUILD §3, "Done means").
 * Until package 1.8 it also runs the legacy app's own verify, so today's gym tracker keeps working.
 */

import { spawnSync } from 'node:child_process';
import { ROOT } from '../tools/repo.ts';

const STEPS: readonly (readonly [string, readonly string[]])[] = [
  ['toolchain', ['build/toolchain.mts']],
  ['typecheck', ['build/typecheck.mts']],
  ['lint', ['build/lint.mts']],
  ['test', ['build/test.mts']],
  ['build', ['build/build.mts']],
  ['legacy:verify', ['legacy/build/verify.mjs']],
];

for (const [name, args] of STEPS) {
  console.log(`\n── ${name}`);
  const result = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0) {
    console.error(`\ncheck failed at ${name}.`);
    process.exit(result.status ?? 1);
  }
}
console.log(`\n${JSON.stringify({ status: 'PASS', gate: 'check', steps: STEPS.map(([name]) => name) })}`);
