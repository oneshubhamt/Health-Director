/**
 * The compiler projects, which file each one must check, and what the compiler says each project
 * contains and imports (BUILD §2).
 *
 * Every first-party TypeScript file has exactly one home project, decided by where it lives, and
 * that project must actually include it. The file list and the import graph come from the compiler
 * itself (`tsc --listFilesOnly --explainFiles`), so type-only imports, re-exports and dynamic
 * imports are all seen, exactly as the compiler resolves them.
 */

import { ROOT, TEST_FILE, binPath, relativeTo, run } from './repo.ts';

export type ProjectId = 'pure' | 'browser' | 'service-worker' | 'node' | 'browser-test' | 'legacy';

export interface Project {
  readonly id: ProjectId;
  readonly config: string;
  readonly libraries: string;
  /** What checks it: the new type-check, or the legacy app's own verify (until package 1.8). */
  readonly checkedBy: 'typecheck' | 'legacy:verify';
}

export const PROJECTS: readonly Project[] = [
  { id: 'pure', config: 'tsconfig.pure.json', libraries: 'ES2022 + Temporal', checkedBy: 'typecheck' },
  { id: 'browser', config: 'tsconfig.browser.json', libraries: 'ES2022 + Temporal + DOM', checkedBy: 'typecheck' },
  {
    id: 'service-worker',
    config: 'tsconfig.service-worker.json',
    libraries: 'ES2022 + Temporal + WebWorker',
    checkedBy: 'typecheck',
  },
  { id: 'node', config: 'tsconfig.node.json', libraries: 'ES2022 + Temporal + Node 26', checkedBy: 'typecheck' },
  {
    id: 'browser-test',
    config: 'tsconfig.browser-test.json',
    libraries: 'ES2022 + Temporal + DOM + Node 26',
    checkedBy: 'typecheck',
  },
  { id: 'legacy', config: 'legacy/tsconfig.json', libraries: 'ES2022 + DOM', checkedBy: 'legacy:verify' },
];

export const NEW_PROJECTS: readonly Project[] = PROJECTS.filter(
  (project) => project.checkedBy === 'typecheck',
);

const PURE_ROOTS = ['source/domain/', 'source/core/', 'content/', 'contracts/'];
const NODE_ROOTS = ['build/', 'tools/', 'tests/'];
/** Tooling that needs the browser's types as well as Node's: the fake browser and the Playwright journeys. */
const BROWSER_TEST_ROOT = 'tests/browser/';

/** Whether a file is a test of browser code: beside it in source/, but not in the pure layers or the worker. */
function testsBrowserCode(file: string): boolean {
  return (
    file.startsWith('source/') &&
    !PURE_ROOTS.some((root) => file.startsWith(root)) &&
    !file.startsWith('source/worker/')
  );
}

/** The project that must check a TypeScript file, by where it lives; `null` if none may. */
export function homeProject(file: string): ProjectId | null {
  if (file.startsWith('legacy/')) return 'legacy';
  if (file.startsWith(BROWSER_TEST_ROOT)) return 'browser-test';
  if (TEST_FILE.test(file)) return testsBrowserCode(file) ? 'browser-test' : 'node';
  if (NODE_ROOTS.some((root) => file.startsWith(root))) return 'node';
  if (PURE_ROOTS.some((root) => file.startsWith(root))) return 'pure';
  if (file.startsWith('source/worker/')) return 'service-worker';
  if (file.startsWith('source/')) return 'browser';
  return null;
}

/** One import: `from` imports `to`, written as `specifier`. */
export interface Edge {
  readonly from: string;
  readonly to: string;
  readonly specifier: string;
}

export interface ProjectGraph {
  /** Every file the project contains, relative to the root, lib files and dependencies included. */
  readonly files: readonly string[];
  readonly edges: readonly Edge[];
}

const REASON = /^\s+(?:Imported|Referenced|Type library referenced) via (['"])(.*?)\1 from file '([^']+)'/u;

/** Reads the output of `tsc --listFilesOnly --explainFiles`. */
export function parseExplainFiles(output: string, root: string = ROOT): ProjectGraph {
  const files: string[] = [];
  const edges: Edge[] = [];
  let current: string | null = null;
  for (const line of output.split(/\r?\n/u)) {
    if (line.trim() === '') continue;
    if (!/^\s/u.test(line)) {
      current = relativeTo(root, line.trim());
      files.push(current);
      continue;
    }
    const match = REASON.exec(line);
    if (match === null || current === null) continue;
    const [, , specifier, from] = match;
    if (specifier === undefined || from === undefined) continue;
    edges.push({ from: relativeTo(root, from), to: current, specifier });
  }
  return { files, edges };
}

/**
 * Asks the compiler which files a project contains and what imports what, without type-checking.
 * The compiler is always this repository's own; `root` is where the project is read from.
 */
export function readProjectGraph(config: string, root: string = ROOT): ProjectGraph {
  const result = run(binPath('tsc'), ['-p', config, '--listFilesOnly', '--explainFiles'], root);
  if (result.status !== 0) {
    throw new Error(`tsc could not list ${config}:\n${result.stdout}${result.stderr}`);
  }
  return parseExplainFiles(result.stdout, root);
}

export interface AdmissionProblem {
  readonly file: string;
  readonly problem: string;
}

/**
 * Checks that every first-party TypeScript file is included by its home project. `listed` holds
 * each project's files as the compiler reported them.
 */
export function findUnadmitted(
  tsFiles: readonly string[],
  listed: ReadonlyMap<ProjectId, ReadonlySet<string>>,
): AdmissionProblem[] {
  const problems: AdmissionProblem[] = [];
  for (const file of tsFiles) {
    const home = homeProject(file);
    if (home === null) {
      problems.push({ file, problem: 'is in no compiler project: move it under source/, content/, contracts/, tools/, tests/ or build/' });
      continue;
    }
    if (listed.get(home)?.has(file) !== true) {
      problems.push({ file, problem: `belongs to the ${home} project, which does not include it` });
    }
  }
  return problems;
}

const SUPPRESSIONS = [
  { pattern: /@ts-(?:nocheck|ignore|expect-error)\b/u, what: 'a type-check suppression comment' },
  { pattern: /\b(?:eslint|oxlint)-(?:disable|enable)\b/u, what: 'a lint suppression comment' },
] as const;

/** Finds comments that would switch a type or lint check off (rule 9). */
export function findSuppressions(file: string, text: string): AdmissionProblem[] {
  return SUPPRESSIONS.filter(({ pattern }) => pattern.test(text)).map(({ what }) => ({
    file,
    problem: `contains ${what}`,
  }));
}

/** JavaScript files allowed outside `legacy/`, each with its reason. None so far: first-party code is TypeScript. */
export const JAVASCRIPT_ALLOWED: ReadonlyMap<string, string> = new Map();
