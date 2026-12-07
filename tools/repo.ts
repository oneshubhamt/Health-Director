/**
 * Small helpers shared by the build scripts and the repository-wide tests: where the repository is,
 * which files are first-party, and how to run a tool from `node_modules/.bin`.
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository root. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Directories that hold no first-party code: version control, dependencies, output and scratch. */
const NOT_FIRST_PARTY = new Set([
  '.git',
  'node_modules',
  'dist',
  '.tmp',
  'coverage',
  'test-results',
  'playwright-report',
]);

export const TS_FILE = /\.(?:ts|mts|cts|tsx)$/u;
export const JS_FILE = /\.(?:js|mjs|cjs|jsx)$/u;
export const TEST_FILE = /\.test\.m?ts$/u;

/** A path relative to `root`, with '/' separators. */
export function relativeTo(root: string, file: string): string {
  return path.relative(root, path.resolve(root, file)).split(path.sep).join('/');
}

/** Every first-party file under `root`, relative to it, sorted. */
export function listFirstPartyFiles(root: string = ROOT): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (NOT_FIRST_PARTY.has(entry.name)) continue;
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile()) found.push(relativeTo(root, absolute));
    }
  };
  walk(root);
  return found.sort();
}

/** The path of a tool installed in `node_modules/.bin`. */
export function binPath(tool: string, root: string = ROOT): string {
  const suffix = process.platform === 'win32' ? '.cmd' : '';
  const file = path.join(root, 'node_modules', '.bin', `${tool}${suffix}`);
  if (!fs.existsSync(file)) throw new Error(`${tool} is not installed. Run "npm ci" first.`);
  return file;
}

export interface RunResult {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}

/** Runs a command to completion and returns what it printed. Never throws for a non-zero exit. */
export function run(command: string, args: readonly string[], cwd: string = ROOT): RunResult {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error !== undefined) throw result.error;
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}

/** Like `run`, but without blocking, so independent commands can run side by side. */
export function runAsync(command: string, args: readonly string[], cwd: string = ROOT): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      resolve({ status: code ?? 1, stdout, stderr });
    });
  });
}

/** Makes a fresh scratch directory under `.tmp/` (ignored by git); the caller removes it. */
export function makeScratchDir(prefix: string, root: string = ROOT): string {
  const base = path.join(root, '.tmp');
  fs.mkdirSync(base, { recursive: true });
  return fs.mkdtempSync(path.join(base, `${prefix}-`));
}
