import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runTypecheck } from './typecheck.mjs';
import { verifyBuild } from './build.mjs';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseRoot(argv) {
  let rootDir = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root') {
      const next = argv[i + 1];
      if (!next) throw new Error('Missing path after --root.');
      rootDir = path.resolve(next);
      i += 1;
    } else {
      throw new Error(`Unknown option: ${argv[i]}`);
    }
  }
  return rootDir;
}

const ROOT = parseRoot(process.argv.slice(2));

runTypecheck({ lint: false, rootDir: ROOT });
runTypecheck({ lint: true, rootDir: ROOT });
await verifyBuild({ rootDir: ROOT });

const smokeResult = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'smoke.cjs')], {
  cwd: ROOT,
  stdio: 'inherit',
});
if (smokeResult.error) throw smokeResult.error;
if (smokeResult.status !== 0) process.exit(smokeResult.status ?? 1);

const unitResult = spawnSync(
  process.execPath,
  ['--test', path.join(ROOT, 'tests', 'core.test.mjs')],
  {
    cwd: ROOT,
    stdio: 'inherit',
  },
);
if (unitResult.error) throw unitResult.error;
if (unitResult.status !== 0) process.exit(unitResult.status ?? 1);

console.log(JSON.stringify({ status: 'PASS', gate: 'verify' }));
