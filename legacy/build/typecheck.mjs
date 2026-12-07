import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED_TYPESCRIPT_VERSION = '7.0.2';

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function parseArgs(argv) {
  let lint = false;
  let rootDir = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--lint') {
      lint = true;
    } else if (arg === '--root') {
      const next = argv[i + 1];
      invariant(next, 'Missing path after --root.');
      rootDir = path.resolve(next);
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return { lint, rootDir };
}

function walkFiles(dir, prefix = '') {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(absolute, relative));
    } else {
      results.push(relative);
    }
  }
  return results.sort();
}

// The legacy app lives in legacy/ and shares the repository root's node_modules,
// so look for the tool in each directory from rootDir upwards.
function binPath(rootDir, tool) {
  const suffix = process.platform === 'win32' ? '.cmd' : '';
  for (const start of [rootDir, DEFAULT_ROOT]) {
    let dir = path.resolve(start);
    for (;;) {
      const candidate = path.join(dir, 'node_modules', '.bin', `${tool}${suffix}`);
      if (fs.existsSync(candidate)) return candidate;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  throw new Error(`Missing ${tool} binary in node_modules/.bin. Run "npm install" first.`);
}

export function runTypecheck({ lint = false, rootDir = DEFAULT_ROOT } = {}) {
  const sourceDir = path.join(rootDir, 'source');
  invariant(fs.existsSync(sourceDir), `Missing source directory: ${sourceDir}`);

  const allSourceFiles = walkFiles(sourceDir);
  const jsFiles = allSourceFiles.filter((file) => /\.(?:js|jsx|mjs|cjs)$/u.test(file));
  invariant(
    jsFiles.length === 0,
    `Canonical source/ must not contain JavaScript files: ${jsFiles.join(', ')}`,
  );

  const tsFiles = allSourceFiles
    .filter((file) => /\.(?:ts|mts|cts)$/u.test(file))
    .map((file) => `source/${file}`);
  invariant(tsFiles.length > 0, 'No TypeScript files found under source/.');

  for (const file of tsFiles) {
    const content = fs.readFileSync(path.join(rootDir, file), 'utf8');
    invariant(
      !/@ts-(?:nocheck|ignore|expect-error)\b/u.test(content),
      `Type suppression comment is forbidden in ${file}.`,
    );
  }

  const tsconfigPath = path.join(rootDir, 'tsconfig.json');
  invariant(fs.existsSync(tsconfigPath), `Missing tsconfig.json at ${tsconfigPath}`);

  const tscBin = binPath(rootDir, 'tsc');
  const versionRes = spawnSync(tscBin, ['--version'], {
    cwd: rootDir,
    encoding: 'utf8',
  });
  if (versionRes.error) throw versionRes.error;
  invariant(versionRes.status === 0, `Failed to query tsc version: ${versionRes.stderr}`);
  const versionOut = versionRes.stdout.trim();
  invariant(
    versionOut === `Version ${EXPECTED_TYPESCRIPT_VERSION}`,
    `Expected TypeScript ${EXPECTED_TYPESCRIPT_VERSION}, got "${versionOut}".`,
  );

  if (!lint) {
    const result = spawnSync(tscBin, ['--project', 'tsconfig.json'], {
      cwd: rootDir,
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  } else {
    const oxlintBin = binPath(rootDir, 'oxlint');
    const oxlintConfig = path.join(rootDir, '.oxlintrc.json');
    invariant(fs.existsSync(oxlintConfig), `Missing .oxlintrc.json at ${oxlintConfig}`);
    const result = spawnSync(
      oxlintBin,
      ['--type-aware', '--tsconfig', 'tsconfig.json', '--config', '.oxlintrc.json', '--deny-warnings', ...tsFiles],
      {
        cwd: rootDir,
        stdio: 'inherit',
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }

  const summary = {
    status: 'PASS',
    gate: lint ? 'typed-lint' : 'strict-typecheck',
    typescript: EXPECTED_TYPESCRIPT_VERSION,
    checkedFiles: tsFiles.length,
  };
  console.log(JSON.stringify(summary));
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseArgs(process.argv.slice(2));
  runTypecheck(options);
}
