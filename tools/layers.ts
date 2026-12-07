/**
 * The layers of the code and the direction their dependencies may point (BUILD §1, rule 4):
 *
 *     ui → app → core → domain ← data
 *
 * A layer may import the layers below it. `data` sits beside the others: only the entry (the
 * composition root) imports it, and wires it to `app` through ports. `contracts` may be read by
 * anyone; `content` is the library, whose types come from `domain`. Tests, tools and build scripts
 * may import anything; nothing in the app may import them or `legacy/`. A package reaches the app only
 * as a declared runtime dependency, imported by the one file the inventory names for it.
 */

import { RUNTIME_DEPENDENCIES } from '../contracts/dependency-inventory.ts';
import type { Edge } from './projects.ts';
import { TEST_FILE } from './repo.ts';

export type Layer =
  | 'contracts'
  | 'domain'
  | 'content'
  | 'core'
  | 'data'
  | 'app'
  | 'ui'
  | 'worker'
  | 'entry'
  | 'tooling'
  | 'package';

/**
 * The entry layer: the files the build bundles (the early boot script and the app's entry), the
 * composition root the entry loads once Temporal is there, and the Temporal fallback.
 */
export const ENTRIES = ['source/main.ts', 'source/boot.ts', 'source/root.ts', 'source/temporal-fallback.ts'] as const;

const DIRECTORY_LAYERS: readonly (readonly [string, Layer])[] = [
  ['contracts/', 'contracts'],
  ['content/', 'content'],
  ['source/domain/', 'domain'],
  ['source/core/', 'core'],
  ['source/data/', 'data'],
  ['source/app/', 'app'],
  ['source/ui/', 'ui'],
  ['source/worker/', 'worker'],
  ['tools/', 'tooling'],
  ['tests/', 'tooling'],
  ['build/', 'tooling'],
];

/** The package a file in `node_modules/` belongs to (`temporal-polyfill`, `@scope/name`), or `null`. */
export function packageOf(file: string): string | null {
  const at = file.lastIndexOf('node_modules/');
  if (at === -1) return null;
  const parts = file.slice(at + 'node_modules/'.length).split('/');
  const [first, second] = parts;
  if (first === undefined || first === '') return null;
  return first.startsWith('@') && second !== undefined ? `${first}/${second}` : first;
}

/** Whether `from` is the one file allowed to import the runtime dependency that `to` is part of. */
function isDeclaredRuntimeImport(from: string, to: string): boolean {
  const name = packageOf(to);
  if (name === null || !Object.hasOwn(RUNTIME_DEPENDENCIES, name)) return false;
  return Object.entries(RUNTIME_DEPENDENCIES).some(
    ([dependency, declared]) => dependency === name && declared.importedBy === from,
  );
}

/** The layer a file belongs to, or `null` if it is in none (which is itself a fault). */
export function layerOf(file: string): Layer | null {
  if (file.startsWith('node_modules/') || file.includes('/node_modules/')) return 'package';
  if (TEST_FILE.test(file) && !file.startsWith('legacy/')) return 'tooling';
  if (ENTRIES.some((entry) => entry === file)) return 'entry';
  for (const [prefix, layer] of DIRECTORY_LAYERS) {
    if (file.startsWith(prefix)) return layer;
  }
  return null;
}

const EVERYTHING: readonly Layer[] = [
  'contracts',
  'domain',
  'content',
  'core',
  'data',
  'app',
  'ui',
  'worker',
  'entry',
  'tooling',
  'package',
];

/** For each layer, the other layers it may import. A layer may always import itself. */
export const MAY_IMPORT: Readonly<Record<Layer, readonly Layer[]>> = {
  contracts: [],
  domain: ['contracts'],
  content: ['domain', 'contracts'],
  core: ['domain', 'contracts'],
  data: ['domain', 'contracts'],
  app: ['core', 'domain', 'content', 'contracts'],
  ui: ['app', 'core', 'domain', 'contracts'],
  worker: ['core', 'domain', 'contracts'],
  entry: ['ui', 'app', 'core', 'data', 'domain', 'contracts'],
  tooling: EVERYTHING,
  package: EVERYTHING,
};

export interface Violation {
  readonly from: string;
  readonly to: string;
  readonly specifier: string;
  readonly why: string;
}

/** Every import that points the wrong way, or comes from or goes to a file in no layer. */
export function findWrongArrows(edges: readonly Edge[]): Violation[] {
  const violations: Violation[] = [];
  for (const edge of edges) {
    const from = layerOf(edge.from);
    const to = layerOf(edge.to);
    if (from === null) {
      violations.push({ ...edge, why: `${edge.from} is in no layer` });
    } else if (to === null) {
      violations.push({ ...edge, why: `${edge.to} is in no layer, so ${from} may not import it` });
    } else if (from !== to && !MAY_IMPORT[from].includes(to) && !isDeclaredRuntimeImport(edge.from, edge.to)) {
      violations.push({ ...edge, why: `${from} may not import ${to}` });
    }
  }
  return violations;
}

/** The layers that must be pure: the same inputs always give the same result (rule 1). */
export const PURE_LAYERS: readonly Layer[] = ['contracts', 'domain', 'content', 'core'];

/**
 * The clock and chance. The `pure` compiler project already rejects screens, storage and Node; these
 * remain in plain ES2022, so they are looked for in the text. A date is passed in, never read.
 */
const CLOCK_AND_CHANCE = [
  { pattern: /\bDate\.now\s*\(/u, what: 'reads the clock (Date.now)' },
  { pattern: /\bnew\s+Date\s*\(\s*\)/u, what: 'reads the clock (a Date with no arguments)' },
  { pattern: /(?<![\w.$])Date\s*\(\s*\)/u, what: 'reads the clock (Date called as a function)' },
  { pattern: /\bTemporal\s*(?:\.\s*Now\b|\[\s*['"`]Now['"`]\s*\])/u, what: 'reads the clock (Temporal.Now)' },
  { pattern: /\{[^}]*\bNow\b[^}]*\}\s*=\s*Temporal\b/u, what: 'reads the clock (Temporal.Now, destructured)' },
  { pattern: /\bMath\.random\s*\(/u, what: 'uses chance (Math.random)' },
  { pattern: /\bcrypto\s*\.\s*(?:randomUUID|getRandomValues)\b/u, what: 'uses chance (crypto)' },
] as const;

/** Reasons a pure file's text breaks purity. */
export function findClockAndChance(text: string): string[] {
  return CLOCK_AND_CHANCE.filter(({ pattern }) => pattern.test(text)).map(({ what }) => what);
}
