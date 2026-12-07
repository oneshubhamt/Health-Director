/**
 * Dependency inventory: every dependency, and why it is there.
 *
 * This file is the authority (BUILD §2). `package.json`, the lockfile and `.node-version` must match it
 * exactly, and the running tools must report these versions; tests and `build/toolchain.mts` check both.
 * Every package in the lockfile is accounted for here, the ones the direct dependencies bring
 * included, with its version and licence (Study Director's dependency assurance). Nothing here ships to
 * the browser: the app's only runtime code is its own, which a test checks against the bundler's own
 * list of inputs. Adding a dependency is the owner's decision (AGENTS.md, BUILD §3).
 */

export interface Toolchain {
  readonly node: string;
  readonly npm: string;
}

export interface DevDependency {
  readonly version: string;
  readonly licence: string;
  readonly why: string;
  /** Always false: development tools never reach the browser. */
  readonly ships: false;
}

export const TOOLCHAIN = {
  node: '26.12.1',
  npm: '12.2.1',
} as const satisfies Toolchain;

export const DEV_DEPENDENCIES = {
  typescript: {
    version: '7.0.2',
    licence: 'Apache-2.0',
    why: 'The compiler. Type-checks every compiler project, strict (rule 9).',
    ships: false,
  },
  oxlint: {
    version: '1.89.0',
    licence: 'MIT',
    why: 'The linter, with type-aware rules (no `any`, no floating promises, exhaustive switches).',
    ships: false,
  },
  'oxlint-tsgolint': {
    version: '7.0.2005',
    licence: 'MIT',
    why: "oxlint's TypeScript 7 backend, which gives the type-aware rules their type information.",
    ships: false,
  },
  esbuild: {
    version: '0.25.12',
    licence: 'MIT',
    why: 'Bundles the app into ES modules, and the legacy app into its single file. Its install script is not run (allowScripts).',
    ships: false,
  },
  '@types/node': {
    version: '26.6.11',
    licence: 'MIT',
    why: 'Node 26 type declarations for the node compiler project (tools, build scripts and tests). Owner approved, 7 Dec 2026.',
    ships: false,
  },
} as const satisfies Readonly<Record<string, DevDependency>>;

export type DevDependencyName = keyof typeof DEV_DEPENDENCIES;

export interface TransitiveDependency {
  readonly version: string;
  readonly licence: string;
  /** The direct dependency that brings it. */
  readonly from: DevDependencyName;
  readonly why: string;
  readonly ships: false;
}

/** Packages a direct dependency brings with it. */
export const TRANSITIVE_DEPENDENCIES = {
  'undici-types': {
    version: '8.9.0',
    licence: 'MIT',
    from: '@types/node',
    why: "Type declarations that Node's own types refer to (fetch and web streams).",
    ships: false,
  },
} as const satisfies Readonly<Record<string, TransitiveDependency>>;

export interface PlatformFamily {
  /** Every package in the family is named with this prefix. */
  readonly prefix: string;
  readonly from: DevDependencyName;
  readonly version: string;
  readonly licence: string;
  /** How many there are: one per operating system and processor the tool supports. */
  readonly count: number;
}

/**
 * The tools' native programs, one package per operating system and processor. npm installs only the
 * one for the machine it runs on, but the lockfile lists them all. Each family is pinned to its tool's
 * version and counted, so a package that joins a family is noticed.
 */
export const PLATFORM_BINARIES = [
  { prefix: '@esbuild/', from: 'esbuild', version: '0.25.12', licence: 'MIT', count: 26 },
  { prefix: '@oxlint/binding-', from: 'oxlint', version: '1.89.0', licence: 'MIT', count: 19 },
  { prefix: '@oxlint-tsgolint/', from: 'oxlint-tsgolint', version: '7.0.2005', licence: 'MIT', count: 6 },
  { prefix: '@typescript/typescript-', from: 'typescript', version: '7.0.2', licence: 'Apache-2.0', count: 20 },
] as const satisfies readonly PlatformFamily[];

/** Runtime dependencies: none. The browser receives only this repository's code. */
export const RUNTIME_DEPENDENCIES = {} as const satisfies Readonly<Record<string, never>>;
