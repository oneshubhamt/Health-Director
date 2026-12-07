import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NEW_PROJECTS,
  PROJECTS,
  findSuppressions,
  findUnadmitted,
  homeProject,
  parseExplainFiles,
  type ProjectId,
} from './projects.ts';

describe('home projects', () => {
  it('gives each kind of file the project for its environment', () => {
    const cases: readonly (readonly [string, ProjectId | null])[] = [
      ['source/domain/startup-mirror.ts', 'pure'],
      ['source/core/rules.ts', 'pure'],
      ['content/foods.ts', 'pure'],
      ['contracts/format-ledger.ts', 'pure'],
      ['source/data/startup-mirror.ts', 'browser'],
      ['source/ui/shell.ts', 'browser'],
      ['source/app/today.ts', 'browser'],
      ['source/boot.ts', 'browser'],
      ['source/main.ts', 'browser'],
      ['source/worker/service-worker.ts', 'service-worker'],
      ['source/core/rules.test.ts', 'node'],
      ['source/domain/codec.test.ts', 'node'],
      ['source/worker/service-worker.test.ts', 'node'],
      ['source/data/person-store.test.ts', 'browser-test'],
      ['source/app/undo.test.ts', 'browser-test'],
      ['source/ui/shell.test.ts', 'browser-test'],
      ['source/main.test.ts', 'browser-test'],
      ['tests/browser/journeys.test.ts', 'browser-test'],
      ['tests/browser/fake-browser.ts', 'browser-test'],
      ['tests/probes.test.ts', 'node'],
      ['tools/layers.ts', 'node'],
      ['build/check.mts', 'node'],
      ['legacy/source/main.ts', 'legacy'],
      ['scripts/stray.ts', null],
      ['stray.ts', null],
    ];
    for (const [file, project] of cases) assert.equal(homeProject(file), project, file);
  });

  it('has the five new projects, each checked by the type gate', () => {
    assert.deepEqual(
      NEW_PROJECTS.map((project) => project.id),
      ['pure', 'browser', 'service-worker', 'node', 'browser-test'],
    );
    assert.equal(new Set(PROJECTS.map((project) => project.config)).size, PROJECTS.length);
  });
});

describe('admission', () => {
  const listed = new Map<ProjectId, ReadonlySet<string>>([
    ['pure', new Set(['source/core/rules.ts'])],
    ['browser', new Set(['source/core/rules.ts', 'source/ui/shell.ts'])],
    ['node', new Set(['tests/build.test.ts'])],
  ]);

  it('admits a file its home project includes', () => {
    assert.deepEqual(findUnadmitted(['source/core/rules.ts', 'source/ui/shell.ts', 'tests/build.test.ts'], listed), []);
  });

  it('refuses a file included only by a project that is not its home', () => {
    // The browser project reaches core files through imports; that does not check them as pure code.
    const withoutPure = new Map(listed).set('pure', new Set());
    assert.deepEqual(
      findUnadmitted(['source/core/rules.ts'], withoutPure).map((problem) => problem.file),
      ['source/core/rules.ts'],
    );
  });

  it('refuses a file no project includes, and a file in no project at all', () => {
    const problems = findUnadmitted(['source/ui/orphan.ts', 'scripts/stray.ts'], listed);
    assert.deepEqual(
      problems.map((problem) => problem.file),
      ['source/ui/orphan.ts', 'scripts/stray.ts'],
    );
    assert.match(problems[0]?.problem ?? '', /browser project/u);
    assert.match(problems[1]?.problem ?? '', /no compiler project/u);
  });
});

describe('suppressions', () => {
  // Assembled from pieces: the type gate scans every file's text, this one included.
  const ts = '@ts-';
  const disable = '-disable';

  it('finds every comment that would switch a check off', () => {
    for (const text of [
      `// ${ts}ignore`,
      `// ${ts}expect-error because`,
      `// ${ts}nocheck`,
      `/* eslint${disable} */`,
      `// oxlint${disable}-next-line no-console`,
      `/* oxlint${disable.replace('dis', 'en')} */`,
    ]) {
      assert.equal(findSuppressions('x.ts', text).length, 1, text);
    }
  });

  it('leaves ordinary text alone', () => {
    for (const text of ['const ignore = true;', '// the ts compiler', 'disableEslint()', '@ts-ignored']) {
      assert.deepEqual(findSuppressions('x.ts', text), [], text);
    }
  });
});

describe('reading the compiler graph', () => {
  const root = '/repo';
  const output = [
    '/repo/node_modules/typescript/lib/lib.es2022.d.ts',
    "   Library 'lib.es2022.d.ts' specified in compilerOptions",
    '/repo/contracts/limits.ts',
    "   Imported via '../../contracts/limits.ts' from file '/repo/source/domain/thing.ts'",
    '/repo/source/domain/thing.ts',
    "   Imported via \"../domain/thing.ts\" from file '/repo/source/core/rules.ts'",
    "   Matched by include pattern 'source/**/*.ts' in '/repo/tsconfig.json'",
    '/repo/node_modules/@types/node/assert.d.ts',
    "   Referenced via './assert.d.ts' from file '/repo/node_modules/@types/node/index.d.ts'",
    '/repo/node_modules/@types/node/index.d.ts',
    "   Type library referenced via 'node' from file '/repo/source/core/rules.ts'",
    '',
  ].join('\n');

  it('lists every file, relative to the root', () => {
    assert.deepEqual(parseExplainFiles(output, root).files, [
      'node_modules/typescript/lib/lib.es2022.d.ts',
      'contracts/limits.ts',
      'source/domain/thing.ts',
      'node_modules/@types/node/assert.d.ts',
      'node_modules/@types/node/index.d.ts',
    ]);
  });

  it('reads imports, references and type-library references as arrows; nothing else', () => {
    assert.deepEqual(parseExplainFiles(output, root).edges, [
      { from: 'source/domain/thing.ts', to: 'contracts/limits.ts', specifier: '../../contracts/limits.ts' },
      { from: 'source/core/rules.ts', to: 'source/domain/thing.ts', specifier: '../domain/thing.ts' },
      { from: 'node_modules/@types/node/index.d.ts', to: 'node_modules/@types/node/assert.d.ts', specifier: './assert.d.ts' },
      { from: 'source/core/rules.ts', to: 'node_modules/@types/node/index.d.ts', specifier: 'node' },
    ]);
  });
});
