/**
 * Negative probes (BUILD §3): each gate is shown small faults it must catch, beside a clean twin it
 * must pass. A gate that quietly stops checking (a project that loses its libraries or a strict flag,
 * a linter that loses its type information, a graph that loses type-only or dynamic imports) fails
 * here instead of passing everything.
 *
 * Every probe is written under `.tmp/` with a tsconfig.json that extends the real project, so the
 * probe is checked exactly as the code that lives there would be.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { findWrongArrows } from '../tools/layers.ts';
import { NEW_PROJECTS, readProjectGraph, type ProjectId } from '../tools/projects.ts';
import { ROOT, binPath, makeScratchDir, runAsync, type RunResult } from '../tools/repo.ts';

const scratch = makeScratchDir('probes');
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

type Files = Readonly<Record<string, string>>;

/** A file the gate must refuse, and the error it must refuse it with. */
interface Fault {
  readonly file: string;
  readonly text: string;
  readonly expect: string;
}

/** Writes files into a new folder (making subfolders as needed); returns the folder. */
function writeFolder(name: string, files: Files, config: unknown): string {
  const dir = path.join(scratch, name);
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text, 'utf8');
  }
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify(config, null, 2), 'utf8');
  return dir;
}

/** A folder whose tsconfig.json extends the real project and checks only the given files. */
function probeProject(project: ProjectId, name: string, files: Files): string {
  const real = NEW_PROJECTS.find((candidate) => candidate.id === project);
  assert.ok(real !== undefined, project);
  return writeFolder(`${project}-${name}`, files, {
    extends: path.join(ROOT, real.config),
    include: [],
    files: Object.keys(files),
  });
}

function faultFiles(faults: readonly Fault[]): Files {
  return Object.fromEntries(faults.map((fault) => [fault.file, fault.text]));
}

function typeCheck(dir: string): Promise<RunResult> {
  return runAsync(binPath('tsc'), ['-p', path.join(dir, 'tsconfig.json'), '--pretty', 'false']);
}

function lint(dir: string, files: Files): Promise<RunResult> {
  return runAsync(binPath('oxlint'), [
    '--type-aware',
    '--tsconfig',
    path.join(dir, 'tsconfig.json'),
    '--config',
    path.join(ROOT, '.oxlintrc.json'),
    '--deny-warnings',
    '--no-ignore',
    '--format',
    'json',
    ...Object.keys(files).map((file) => path.join(dir, file)),
  ]);
}

/** The compiler's error codes for each file, by file name. */
function typeErrors(result: RunResult): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  for (const match of `${result.stdout}${result.stderr}`.matchAll(/^(.+?)\(\d+,\d+\): error (TS\d+):/gmu)) {
    const [, file, code] = match;
    if (file === undefined || code === undefined) continue;
    const name = path.basename(file);
    found.set(name, (found.get(name) ?? new Set()).add(code));
  }
  return found;
}

/** The linter's rules that fired for each file, by file name. */
function lintErrors(result: RunResult): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  const parsed: unknown = JSON.parse(result.stdout);
  assert.ok(typeof parsed === 'object' && parsed !== null && 'diagnostics' in parsed, result.stdout + result.stderr);
  assert.ok(Array.isArray(parsed.diagnostics));
  for (const diagnostic of parsed.diagnostics as unknown[]) {
    assert.ok(typeof diagnostic === 'object' && diagnostic !== null);
    assert.ok('filename' in diagnostic && typeof diagnostic.filename === 'string');
    assert.ok('code' in diagnostic && typeof diagnostic.code === 'string');
    const name = path.basename(diagnostic.filename);
    found.set(name, (found.get(name) ?? new Set()).add(diagnostic.code));
  }
  return found;
}

/** Asserts that every fault was refused with its expected error, and that every file was refused. */
function assertCaught(faults: readonly Fault[], found: ReadonlyMap<string, ReadonlySet<string>>, output: string): void {
  for (const fault of faults) {
    assert.ok(found.get(fault.file)?.has(fault.expect) === true, `${fault.file} should fail with ${fault.expect}:\n${output}`);
  }
}

// ── The type gate ─────────────────────────────────────────────────────────────────────────────

/** The projects probed: every project the type gate checks (a test below holds the two lists together). */
const PROBED = ['pure', 'browser', 'service-worker', 'node', 'browser-test'] as const satisfies readonly ProjectId[];
type Probed = (typeof PROBED)[number];

const NODE_GLOBAL: Fault = { file: 'node.ts', text: 'export const cwd = process.cwd();\n', expect: 'TS2591' };
const SCREEN: Fault = { file: 'screen.ts', text: 'export const title = document.title;\n', expect: 'TS2584' };

const TYPE_FAULTS: Readonly<Record<Probed, readonly Fault[]>> = {
  pure: [
    SCREEN,
    { file: 'storage.ts', text: "export const saved = localStorage.getItem('key');\n", expect: 'TS2304' },
    NODE_GLOBAL,
    { file: 'newer-library.ts', text: 'export const sorted = [3, 1, 2].toSorted();\n', expect: 'TS2550' },
    {
      file: 'unchecked-index.ts',
      text: 'const values: readonly number[] = [1];\nexport const first: number = values[0];\n',
      expect: 'TS2322',
    },
    {
      file: 'exact-optional.ts',
      text: 'interface Choice {\n  readonly note?: string;\n}\nexport const choice: Choice = { note: undefined };\n',
      expect: 'TS2375',
    },
    { file: 'implicit-any.ts', text: 'export function same(value) {\n  return value;\n}\n', expect: 'TS7006' },
    {
      file: 'index-signature.ts',
      text: 'const counts: Record<string, number> = {};\nexport const total = counts.total;\n',
      expect: 'TS4111',
    },
    { file: 'enum.ts', text: 'export enum Theme {\n  Light,\n  Dark,\n}\n', expect: 'TS1294' },
    {
      file: 'unused.ts',
      text: 'export function one(): number {\n  const unused = 2;\n  return 1;\n}\n',
      expect: 'TS6133',
    },
    {
      file: 'missing-return.ts',
      text: 'export function sign(n: number): number | undefined {\n  if (n > 0) {\n    return 1;\n  }\n}\n',
      expect: 'TS7030',
    },
  ],
  browser: [
    { file: 'worker-only.ts', text: 'export const clients = self.clients;\n', expect: 'TS2339' },
    NODE_GLOBAL,
  ],
  'service-worker': [SCREEN, NODE_GLOBAL],
  node: [SCREEN],
  'browser-test': [
    { file: 'worker-only.ts', text: 'export const clients = self.clients;\n', expect: 'TS2339' },
    { file: 'newer-library.ts', text: 'export const sorted = [3, 1, 2].toSorted();\n', expect: 'TS2550' },
  ],
};

const CLEAN: Readonly<Record<Probed, Files>> = {
  pure: {
    'clean.ts': [
      'const values: readonly number[] = [3, 1, 2];',
      'export const first: number = values[0] ?? 0;',
      'export const sorted: readonly number[] = [...values].sort((a, b) => a - b);',
      'export function add(a: number, b: number): number {',
      '  return a + b;',
      '}',
      "export const day: string = Temporal.PlainDate.from('2026-12-07').add({ days: 1 }).toString();",
      'export async function later(): Promise<number> {',
      '  const value = await Promise.resolve(1);',
      '  return value;',
      '}',
      '',
    ].join('\n'),
  },
  browser: {
    'clean.ts': [
      'export const title: string = document.title;',
      'export async function persist(): Promise<boolean> {',
      '  const granted = await navigator.storage.persist();',
      '  return granted;',
      '}',
      '',
    ].join('\n'),
  },
  'service-worker': {
    'clean.ts': [
      'declare const self: ServiceWorkerGlobalScope;',
      'export async function claim(): Promise<void> {',
      '  await self.clients.claim();',
      '}',
      '',
    ].join('\n'),
  },
  node: {
    'clean.ts': [
      "import fs from 'node:fs';",
      'export async function read(file: string): Promise<string> {',
      "  const text = await fs.promises.readFile(file, 'utf8');",
      '  return text;',
      '}',
      '',
    ].join('\n'),
  },
  'browser-test': {
    'clean.ts': [
      "import fs from 'node:fs';",
      'export const title: string = document.title;',
      "export const day: string = Temporal.PlainDate.from('2026-12-07').toString();",
      'export async function read(file: string): Promise<string> {',
      "  const text = await fs.promises.readFile(file, 'utf8');",
      '  return text;',
      '}',
      '',
    ].join('\n'),
  },
};

// ── The lint gate ─────────────────────────────────────────────────────────────────────────────
// Each fault type-checks cleanly; only the linter, with the right project's types, can see it.
// A promise left floating is visible only if the linter knows the call returns a promise: from
// the DOM, WebWorker or Node types, so a lost type project shows up as a missed fault.

const FLOATING = 'typescript(no-floating-promises)';

const LINT_FAULTS: Readonly<Record<Probed, readonly Fault[]>> = {
  pure: [
    { file: 'floating.ts', text: 'export function start(): void {\n  Promise.resolve(1);\n}\n', expect: FLOATING },
    { file: 'explicit-any.ts', text: 'export const loose: any = 1;\n', expect: 'typescript(no-explicit-any)' },
    {
      file: 'loose-condition.ts',
      text: 'export function named(name: string | undefined): number {\n  return name ? 1 : 0;\n}\n',
      expect: 'typescript(strict-boolean-expressions)',
    },
    {
      file: 'misused-promise.ts',
      text: 'export const callback: () => void = async () => {\n  await Promise.resolve();\n};\n',
      expect: 'typescript(no-misused-promises)',
    },
    {
      file: 'unsafe-call.ts',
      text: 'export function call(text: string): void {\n  const value = JSON.parse(text);\n  value.call();\n}\n',
      expect: 'typescript(no-unsafe-call)',
    },
    {
      file: 'non-exhaustive.ts',
      text:
        "export function count(choice: 'a' | 'b'): number {\n  switch (choice) {\n    case 'a':\n      return 1;\n  }\n" +
        '  return 0;\n}\n',
      expect: 'typescript(switch-exhaustiveness-check)',
    },
  ],
  browser: [
    { file: 'floating.ts', text: 'export function ask(): void {\n  navigator.storage.persist();\n}\n', expect: FLOATING },
  ],
  'service-worker': [
    {
      file: 'floating.ts',
      text: 'declare const self: ServiceWorkerGlobalScope;\nexport function claim(): void {\n  self.clients.claim();\n}\n',
      expect: FLOATING,
    },
  ],
  node: [
    {
      file: 'floating.ts',
      text: "import fs from 'node:fs';\nexport function read(): void {\n  fs.promises.readFile('x');\n}\n",
      expect: FLOATING,
    },
  ],
  // The browser tests run in Node and drive a page, so they need both kinds of types.
  'browser-test': [
    { file: 'floating-page.ts', text: 'export function ask(): void {\n  navigator.storage.persist();\n}\n', expect: FLOATING },
    {
      file: 'floating-node.ts',
      text: "import fs from 'node:fs';\nexport function read(): void {\n  fs.promises.readFile('x');\n}\n",
      expect: FLOATING,
    },
  ],
};

const projects: readonly Probed[] = PROBED;
const folders = new Map(
  projects.map((project) => [
    project,
    {
      typeFaults: probeProject(project, 'type-faults', faultFiles(TYPE_FAULTS[project])),
      lintFaults: probeProject(project, 'lint-faults', faultFiles(LINT_FAULTS[project])),
      clean: probeProject(project, 'clean', CLEAN[project]),
    },
  ]),
);
const results = new Map(
  await Promise.all(
    projects.map(async (project) => {
      const folder = folders.get(project);
      assert.ok(folder !== undefined);
      const [typeFaults, lintFaultTypes, lintFaults, cleanTypes, cleanLint] = await Promise.all([
        typeCheck(folder.typeFaults),
        typeCheck(folder.lintFaults),
        lint(folder.lintFaults, faultFiles(LINT_FAULTS[project])),
        typeCheck(folder.clean),
        lint(folder.clean, CLEAN[project]),
      ]);
      return [project, { typeFaults, lintFaultTypes, lintFaults, cleanTypes, cleanLint }] as const;
    }),
  ),
);

function resultsFor(project: Probed): NonNullable<ReturnType<typeof results.get>> {
  const found = results.get(project);
  assert.ok(found !== undefined, project);
  return found;
}

// ── The type guarantees, on the real files ────────────────────────────────────────────────────
// Rules 6 and 7 and the budget harness rest on types: a missing Hindi word, a number without its
// note, a budget without a measurement must not compile. Each probe copies the real file, breaks it in
// one way, and type-checks it in its own project; the unbroken copy must pass. A file whose layout no
// longer matches its probe fails here too, so the probe is kept up to date with the file.

/** A change to one real file that its types must refuse. */
interface Mutation {
  readonly name: string;
  readonly file: string;
  readonly project: Probed;
  readonly change: (text: string) => string;
  readonly expect: string;
}

/** Removes one `key: { … },` entry, two spaces in, from the object exported as `object`. */
function removeEntry(object: string, key: string): (text: string) => string {
  return (text) => {
    const start = text.indexOf(`export const ${object}`);
    assert.ok(start >= 0, `${object} is declared`);
    const open = text.indexOf(`\n  ${key}: {\n`, start);
    assert.ok(open >= 0, `${object}.${key} is laid out as an entry`);
    const close = text.indexOf('\n  },', open);
    assert.ok(close >= 0, `${object}.${key} closes`);
    return text.slice(0, open) + text.slice(close + '\n  },'.length);
  };
}

/** Replaces text that must occur exactly once. */
function replaceOnce(find: string, replacement: string): (text: string) => string {
  return (text) => {
    assert.equal(text.split(find).length, 2, `${JSON.stringify(find)} occurs once`);
    return text.replace(find, () => replacement);
  };
}

const MUTATIONS: readonly Mutation[] = [
  {
    name: 'a Hindi word missing',
    file: 'source/ui/kit/words/hi.ts',
    project: 'browser',
    change: replaceOnce("  'firstRun.who': 'यह किसके लिए है?',\n", ''),
    expect: 'TS2741',
  },
  {
    name: 'a Hindi word English does not have',
    file: 'source/ui/kit/words/hi.ts',
    project: 'browser',
    change: replaceOnce('export const hi: WordList = {\n', "export const hi: WordList = {\n  'shell.unknown': 'x',\n"),
    expect: 'TS2353',
  },
  {
    name: 'a rule without its note',
    file: 'source/core/rules.ts',
    project: 'pure',
    change: removeEntry('RULE_NOTES', 'textScaleMax'),
    expect: 'TS2741',
  },
  {
    name: 'a limit without its note',
    file: 'contracts/production-limits.ts',
    project: 'pure',
    change: removeEntry('LIMIT_NOTES', 'bootScriptMaxBytes'),
    expect: 'TS2741',
  },
  {
    name: 'a budget with neither a measurement nor a to-do',
    file: 'tools/budgets.ts',
    project: 'node',
    change: removeEntry('MEASUREMENTS', 'personYear'),
    expect: 'TS2741',
  },
];

/** A copy of a real file whose relative imports still reach the real files beside the original. */
function copyFor(file: string, dir: string): string {
  const from = path.dirname(path.join(ROOT, file));
  return fs
    .readFileSync(path.join(ROOT, file), 'utf8')
    .replace(/(from\s+|import\s*\(\s*)'(\.{1,2}\/[^']+)'/gu, (_whole, lead: string, specifier: string) => {
      const target = path.relative(dir, path.resolve(from, specifier)).split(path.sep).join('/');
      return `${lead}'${target.startsWith('.') ? target : `./${target}`}'`;
    });
}

const mutationRuns = await Promise.all(
  MUTATIONS.map(async (mutation, index) => {
    const name = path.basename(mutation.file);
    const brokenDir = probeProject(mutation.project, `mutation-${String(index)}`, { [name]: '' });
    const cleanDir = probeProject(mutation.project, `unmutated-${String(index)}`, { [name]: '' });
    const original = copyFor(mutation.file, cleanDir);
    fs.writeFileSync(path.join(cleanDir, name), original, 'utf8');
    fs.writeFileSync(path.join(brokenDir, name), mutation.change(copyFor(mutation.file, brokenDir)), 'utf8');
    const [broken, clean] = await Promise.all([typeCheck(brokenDir), typeCheck(cleanDir)]);
    return { mutation, name, broken, clean };
  }),
);

// ── No second way to storage ──────────────────────────────────────────────────────────────────
// Only source/data/ may reach the browser's data stores (BUILD §1). The linter enforces it by path,
// and oxlint reads override paths from the config file's own folder, so the probe is a small
// repository with the real config copied in byte for byte.

const STORAGE_FAULTS: readonly Fault[] = [
  {
    file: 'source/ui/peek.ts',
    text: "export function peek(): string | null {\n  return localStorage.getItem('k');\n}\n",
    expect: 'eslint(no-restricted-globals)',
  },
  {
    file: 'source/app/open.ts',
    text: 'export const database = window.indexedDB;\n',
    expect: 'eslint(no-restricted-properties)',
  },
  {
    file: 'source/main.ts',
    text: 'export const quota = navigator.storage;\n',
    expect: 'eslint(no-restricted-properties)',
  },
];
const STORAGE_CLEAN: Files = {
  'source/data/store.ts': "export function read(): string | null {\n  return localStorage.getItem('k');\n}\n",
};

async function lintStorageProbe(name: string, files: Files): Promise<RunResult> {
  const root = writeFolder(name, files, {
    extends: path.join(ROOT, 'tsconfig.browser.json'),
    include: [],
    files: Object.keys(files),
  });
  fs.copyFileSync(path.join(ROOT, '.oxlintrc.json'), path.join(root, '.oxlintrc.json'));
  return runAsync(
    binPath('oxlint'),
    ['--type-aware', '--tsconfig', 'tsconfig.json', '--config', '.oxlintrc.json', '--deny-warnings', '--no-ignore', '--format', 'json', ...Object.keys(files)],
    root,
  );
}

const [storageFaults, storageClean] = await Promise.all([
  lintStorageProbe('storage-faults', faultFiles(STORAGE_FAULTS)),
  lintStorageProbe('storage-clean', STORAGE_CLEAN),
]);

describe('the type gate', () => {
  it('probes every project the type gate checks', () => {
    assert.deepEqual(
      NEW_PROJECTS.map((project) => project.id),
      [...PROBED],
    );
  });

  for (const project of projects) {
    it(`${project}: refuses each fault with its own error`, () => {
      const { typeFaults } = resultsFor(project);
      assert.notEqual(typeFaults.status, 0);
      assertCaught(TYPE_FAULTS[project], typeErrors(typeFaults), typeFaults.stdout);
    });

    it(`${project}: passes the clean twin`, () => {
      const { cleanTypes } = resultsFor(project);
      assert.equal(cleanTypes.status, 0, cleanTypes.stdout + cleanTypes.stderr);
    });
  }
});

describe('the lint gate', () => {
  for (const project of projects) {
    it(`${project}: refuses each fault, with type information from the ${project} project`, () => {
      const { lintFaultTypes, lintFaults } = resultsFor(project);
      assert.equal(lintFaultTypes.status, 0, `the lint faults must type-check:\n${lintFaultTypes.stdout}`);
      assert.notEqual(lintFaults.status, 0);
      assertCaught(LINT_FAULTS[project], lintErrors(lintFaults), lintFaults.stdout);
    });

    it(`${project}: passes the clean twin`, () => {
      const { cleanLint } = resultsFor(project);
      assert.equal(cleanLint.status, 0, cleanLint.stdout + cleanLint.stderr);
      assert.deepEqual([...lintErrors(cleanLint).keys()], []);
    });
  }
});

describe('the type guarantees, on the real files', () => {
  for (const { mutation, name, broken, clean } of mutationRuns) {
    it(`${mutation.file}: refuses ${mutation.name}`, () => {
      assert.equal(clean.status, 0, `the unbroken copy must pass:\n${clean.stdout}${clean.stderr}`);
      assert.notEqual(broken.status, 0);
      assert.ok(typeErrors(broken).get(name)?.has(mutation.expect) === true, `${mutation.expect} expected:\n${broken.stdout}`);
    });
  }
});

describe('no second way to storage', () => {
  it('refuses the browser\'s data stores anywhere in the app but source/data/', () => {
    assert.notEqual(storageFaults.status, 0);
    const found = lintErrors(storageFaults);
    for (const fault of STORAGE_FAULTS) {
      assert.ok(found.get(path.basename(fault.file))?.has(fault.expect) === true, `${fault.file}: ${fault.expect}\n${storageFaults.stdout}`);
    }
  });

  it('lets source/data/ reach them', () => {
    assert.equal(storageClean.status, 0, storageClean.stdout + storageClean.stderr);
    assert.deepEqual([...lintErrors(storageClean).keys()], []);
  });
});

// ── The dependency-direction test ─────────────────────────────────────────────────────────────
// A small repository with the real layers, read through the compiler as the real one is.

const GRAPH_CONFIG = {
  extends: path.join(ROOT, 'tsconfig.base.json'),
  compilerOptions: { lib: ['ES2022', 'DOM'] },
  include: ['source/**/*.ts', 'contracts/**/*.ts'],
};

const LAYERED: Files = {
  'contracts/limits.ts': 'export const LIMIT = 4;\n',
  'source/domain/thing.ts': [
    "import { LIMIT } from '../../contracts/limits.ts';",
    'export interface Thing {',
    '  readonly size: number;',
    '}',
    'export const biggest: Thing = { size: LIMIT };',
    '',
  ].join('\n'),
  'source/core/size.ts': [
    "import type { Thing } from '../domain/thing.ts';",
    'export function size(thing: Thing): number {',
    '  return thing.size;',
    '}',
    '',
  ].join('\n'),
  'source/data/store.ts': "import { biggest } from '../domain/thing.ts';\nexport const stored = biggest;\n",
  'source/app/show.ts': [
    "import { size } from '../core/size.ts';",
    "import { biggest } from '../domain/thing.ts';",
    'export const shown = size(biggest);',
    '',
  ].join('\n'),
  'source/ui/view.ts': "import { shown } from '../app/show.ts';\nexport const label = String(shown);\n",
  'source/main.ts': [
    "import { stored } from './data/store.ts';",
    "import { label } from './ui/view.ts';",
    'export const started = [stored, label];',
    '',
  ].join('\n'),
};

/** Wrong arrows of every kind the compiler reports: type-only, dynamic, re-export, and a package. */
const WRONG_ARROWS: readonly (Fault & { readonly why: string })[] = [
  {
    file: 'source/core/back.ts',
    text: "import type { label } from '../ui/view.ts';\nexport type Label = typeof label;\n",
    expect: 'type-only import',
    why: 'core may not import ui',
  },
  {
    file: 'source/app/late.ts',
    text: [
      'export async function load(): Promise<number> {',
      "  const store = await import('../data/store.ts');",
      '  return store.stored.size;',
      '}',
      '',
    ].join('\n'),
    expect: 'dynamic import',
    why: 'app may not import data',
  },
  {
    file: 'source/domain/again.ts',
    text: "export * from '../core/size.ts';\n",
    expect: 're-export',
    why: 'domain may not import core',
  },
  {
    file: 'source/ui/tool.ts',
    text: "import type { BuildOptions } from 'esbuild';\nexport type Options = BuildOptions;\n",
    expect: 'a package',
    why: 'ui may not import package',
  },
];

describe('the dependency-direction test', () => {
  it('passes a repository whose arrows all point the right way', () => {
    const root = writeFolder('graph-clean', LAYERED, GRAPH_CONFIG);
    const graph = readProjectGraph('tsconfig.json', root);
    assert.ok(graph.edges.some((edge) => edge.from === 'source/main.ts' && edge.to === 'source/data/store.ts'));
    assert.deepEqual(findWrongArrows(graph.edges), []);
  });

  it('fails each wrong arrow, however it is written', () => {
    const files = { ...LAYERED, ...faultFiles(WRONG_ARROWS) };
    const root = writeFolder('graph-wrong', files, GRAPH_CONFIG);
    const violations = findWrongArrows(readProjectGraph('tsconfig.json', root).edges);
    for (const arrow of WRONG_ARROWS) {
      assert.ok(
        violations.some((violation) => violation.from === arrow.file && violation.why === arrow.why),
        `${arrow.file} (${arrow.expect}): ${arrow.why}`,
      );
    }
    assert.equal(violations.length, WRONG_ARROWS.length, JSON.stringify(violations, null, 2));
  });
});
