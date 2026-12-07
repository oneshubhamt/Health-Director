/**
 * Checks that the tools actually running are the pinned ones in the dependency inventory (BUILD §2).
 * `tests/contracts.test.ts` checks what the repository declares; this checks what is installed and runs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { version as esbuildVersion } from 'esbuild';
import { DEV_DEPENDENCIES, TOOLCHAIN } from '../contracts/dependency-inventory.ts';
import { ROOT, binPath, run } from './repo.ts';

function installedVersion(name: string, root: string): unknown {
  const file = path.join(root, 'node_modules', ...name.split('/'), 'package.json');
  if (!fs.existsSync(file)) return undefined;
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  return typeof parsed === 'object' && parsed !== null && 'version' in parsed ? parsed.version : undefined;
}

function npmVersion(root: string): string {
  const npmCli = process.env['npm_execpath'];
  const result =
    npmCli !== undefined && npmCli.endsWith('.js')
      ? run(process.execPath, [npmCli, '--version'], root)
      : run('npm', ['--version'], root);
  return result.stdout.trim();
}

/** Every way the running toolchain differs from the inventory. Empty when all is pinned. */
export function toolchainProblems(root: string = ROOT): string[] {
  const problems: string[] = [];
  const expect = (what: string, actual: unknown, wanted: string): void => {
    if (actual !== wanted) problems.push(`${what} is ${String(actual)}; the inventory pins ${wanted}`);
  };

  expect('Node', process.version, `v${TOOLCHAIN.node}`);
  expect('.node-version', fs.readFileSync(path.join(root, '.node-version'), 'utf8').trim(), TOOLCHAIN.node);
  expect('npm', npmVersion(root), TOOLCHAIN.npm);
  expect('tsc --version', run(binPath('tsc', root), ['--version'], root).stdout.trim(), `Version ${DEV_DEPENDENCIES.typescript.version}`);
  expect('oxlint --version', run(binPath('oxlint', root), ['--version'], root).stdout.trim(), `Version: ${DEV_DEPENDENCIES.oxlint.version}`);
  expect('esbuild', esbuildVersion, DEV_DEPENDENCIES.esbuild.version);
  for (const [name, dependency] of Object.entries(DEV_DEPENDENCIES)) {
    expect(`installed ${name}`, installedVersion(name, root), dependency.version);
  }
  return problems;
}
