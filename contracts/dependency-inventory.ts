/**
 * Dependency inventory: every dependency, and why it is there.
 *
 * This file is the authority (BUILD §2). `package.json`, the lockfile and `.node-version` must match it
 * exactly, and the running tools must report these versions; tests and `build/toolchain.mts` check both.
 * Nothing here ships to the browser: the app's only runtime code is its own. Adding a dependency is
 * the owner's decision (AGENTS.md, BUILD §3).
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

/** Runtime dependencies: none. The browser receives only this repository's code. */
export const RUNTIME_DEPENDENCIES = {} as const satisfies Readonly<Record<string, never>>;
