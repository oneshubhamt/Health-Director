/**
 * Builds the app into a directory (BUILD §2): ES modules with code splitting, a stylesheet, and the
 * page, with the early boot script inlined in its head. Used by `build/build.mts` (into `dist/`), by
 * the budget harness and by the build tests (into scratch directories).
 */

import fs from 'node:fs';
import path from 'node:path';
import { compileFunction } from 'node:vm';
import { build, type Metafile } from 'esbuild';
import { PRODUCTION_LIMITS } from '../contracts/production-limits.ts';
import { en } from '../source/ui/kit/words/en.ts';
import { ROOT, relativeTo } from './repo.ts';

const SHELL = 'source/shell.html';
const BOOT_ENTRY = 'source/boot.ts';
const APP_ENTRY = 'source/main.ts';
const STYLES_ENTRY = 'source/ui/kit/base.css';

export const MARKERS = {
  title: '<!-- HD:TITLE -->',
  boot: '<!-- HD:BOOT -->',
  styles: '<!-- HD:STYLES -->',
  entry: '<!-- HD:ENTRY -->',
} as const;

export interface BuiltFile {
  /** Relative to the output directory. */
  readonly path: string;
  readonly bytes: number;
}

/** One JavaScript file of the app, and the source files the bundler put into it. */
export interface BuiltChunk {
  /** Relative to the output directory. */
  readonly path: string;
  /** Relative to the root; a package's files are under `node_modules/`. */
  readonly inputs: readonly string[];
  /** Whether the page needs it before the app can show (the entry and its static imports). */
  readonly inShell: boolean;
  /** The source file whose dynamic import loads this chunk, for a chunk loaded only when asked for. */
  readonly entryPoint: string | null;
  /** The chunks it imports statically, which arrive with it. */
  readonly imports: readonly string[];
  /** The chunks it loads only when asked for (dynamic imports). */
  readonly loads: readonly string[];
}

export interface BuildResult {
  readonly outDir: string;
  /** The page, relative to the output directory. */
  readonly page: string;
  readonly entry: string;
  readonly stylesheet: string;
  /** What must arrive before the app can show: the page, its stylesheet, the entry and its static imports. */
  readonly shell: readonly string[];
  readonly files: readonly BuiltFile[];
  readonly bootBytes: number;
  /**
   * Every source file that reached the page (the boot script, the app and its stylesheet), relative to
   * the root, from the bundler's own record. A package would show here as a path in `node_modules/`.
   */
  readonly inputs: readonly string[];
  /** The app's JavaScript files, each with what it holds. */
  readonly chunks: readonly BuiltChunk[];
}

function invariant(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

interface BootBundle {
  readonly code: string;
  readonly inputs: readonly string[];
}

/** The early boot script, bundled and minified into one classic script for inlining. */
export async function buildBoot(root: string = ROOT): Promise<string> {
  return (await bundleBoot(root)).code;
}

async function bundleBoot(root: string): Promise<BootBundle> {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [BOOT_ENTRY],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    metafile: true,
    logLevel: 'silent',
  });
  const [output] = result.outputFiles;
  invariant(output !== undefined && result.outputFiles.length === 1, 'The boot script must bundle to one file.');
  const code = output.text.trim();
  invariant(!/<\/script/iu.test(code), 'The boot script must not contain a closing script tag.');
  compileFunction(code, [], { filename: BOOT_ENTRY });
  const bytes = Buffer.byteLength(code, 'utf8');
  const limit = PRODUCTION_LIMITS.bootScriptMaxBytes;
  invariant(bytes <= limit, `The boot script is ${bytes} bytes; the limit is ${limit}.`);
  return { code, inputs: Object.keys(result.metafile.inputs) };
}

/** The output files the entry needs before it can run: itself and every chunk it imports statically. */
function staticClosure(metafile: Metafile, entry: string): string[] {
  const seen = new Set<string>();
  const queue = [entry];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    if (seen.has(next)) continue;
    seen.add(next);
    for (const imported of metafile.outputs[next]?.imports ?? []) {
      if (imported.kind === 'import-statement' && imported.external !== true) queue.push(imported.path);
    }
  }
  return [...seen];
}

function outputFor(metafile: Metafile, entryPoint: string): string {
  const found = Object.entries(metafile.outputs).find(([, output]) => output.entryPoint === entryPoint);
  invariant(found !== undefined, `The build produced nothing for ${entryPoint}.`);
  return found[0];
}

/** Checks the finished page against what the shell must be. */
export function validatePage(page: string, boot: string): void {
  invariant(!/<!--\s*HD:[A-Z]+\s*-->/u.test(page), 'The page still has an unfilled HD marker.');
  invariant(/<html lang="[a-z]{2}"/u.test(page), 'The page must declare its language.');
  invariant(/<title>[^<]+<\/title>/u.test(page), 'The page must have a title.');

  const scripts = [...page.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gu)];
  const inline = scripts.filter((script) => !/\ssrc=/u.test(script[1] ?? ''));
  invariant(inline.length === 1 && inline[0]?.[2] === boot, 'The only inline script must be the boot script.');

  const bootAt = page.indexOf('<script>');
  const stylesAt = page.indexOf('<link rel="stylesheet"');
  const entryAt = page.indexOf('<script type="module"');
  invariant(
    bootAt !== -1 && stylesAt !== -1 && entryAt !== -1 && bootAt < stylesAt && stylesAt < entryAt,
    'The boot script must come first in the head, then the stylesheet, then the app.',
  );

  for (const match of page.matchAll(/\s(?:src|href)="([^"]*)"/gu)) {
    const url = match[1] ?? '';
    invariant(!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(url), `The page loads ${url} from elsewhere; nothing comes from a CDN.`);
  }
}

export interface BuildOptions {
  readonly root?: string;
  /** Where to write, inside the repository: `dist` or a scratch directory under `.tmp/`. */
  readonly outDir: string;
}

export async function buildApp({ root = ROOT, outDir }: BuildOptions): Promise<BuildResult> {
  const out = path.resolve(root, outDir);
  const place = relativeTo(root, out);
  invariant(place === 'dist' || place.startsWith('.tmp/'), `Refusing to build into ${place}: use dist or .tmp/.`);
  fs.rmSync(out, { recursive: true, force: true });

  const { code: boot, inputs: bootInputs } = await bundleBoot(root);
  const result = await build({
    absWorkingDir: root,
    entryPoints: { main: APP_ENTRY, base: STYLES_ENTRY },
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    outdir: path.join(out, 'assets'),
    entryNames: '[name]-[hash]',
    chunkNames: 'chunk-[hash]',
    metafile: true,
    write: true,
    logLevel: 'silent',
  });

  const fromOut = (output: string): string => relativeTo(out, path.resolve(root, output));
  const entryOutput = outputFor(result.metafile, APP_ENTRY);
  const stylesOutput = outputFor(result.metafile, STYLES_ENTRY);
  const entry = fromOut(entryOutput);
  const stylesheet = fromOut(stylesOutput);

  const shell = fs.readFileSync(path.join(root, SHELL), 'utf8');
  for (const marker of Object.values(MARKERS)) {
    invariant(shell.split(marker).length === 2, `${SHELL} must hold ${marker} exactly once.`);
  }
  const page = shell
    .replace(MARKERS.title, () => escapeHtml(en['app.name']))
    .replace(MARKERS.boot, () => `<script>${boot}</script>`)
    .replace(MARKERS.styles, () => `<link rel="stylesheet" href="${stylesheet}" />`)
    .replace(MARKERS.entry, () => `<script type="module" src="${entry}"></script>`);
  validatePage(page, boot);
  fs.writeFileSync(path.join(out, 'index.html'), page, 'utf8');

  const files = Object.keys(result.metafile.outputs)
    .map(fromOut)
    .concat('index.html')
    .sort()
    .map((file) => ({ path: file, bytes: fs.statSync(path.join(out, file)).size }));
  const shellFiles = ['index.html', stylesheet, ...staticClosure(result.metafile, entryOutput).map(fromOut)];
  const chunks = Object.entries(result.metafile.outputs)
    .filter(([output]) => output.endsWith('.js'))
    .map(([output, details]) => ({
      path: fromOut(output),
      inputs: Object.keys(details.inputs).sort(),
      inShell: shellFiles.includes(fromOut(output)),
      entryPoint: output === entryOutput ? null : (details.entryPoint ?? null),
      imports: details.imports.filter((imported) => imported.kind === 'import-statement' && imported.external !== true).map((imported) => fromOut(imported.path)),
      loads: details.imports.filter((imported) => imported.kind === 'dynamic-import' && imported.external !== true).map((imported) => fromOut(imported.path)),
    }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));

  return {
    outDir: out,
    page: 'index.html',
    entry,
    stylesheet,
    shell: shellFiles,
    files,
    bootBytes: Buffer.byteLength(boot, 'utf8'),
    inputs: [...new Set([...bootInputs, ...Object.keys(result.metafile.inputs)])].sort(),
    chunks,
  };
}

/** The chunk `start` and every chunk it imports statically: what must arrive before it can run. */
export function chunkClosure(chunks: readonly BuiltChunk[], start: string): string[] {
  const byPath = new Map(chunks.map((chunk) => [chunk.path, chunk]));
  const seen = new Set<string>();
  const queue = [start];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    if (seen.has(next)) continue;
    seen.add(next);
    queue.push(...(byPath.get(next)?.imports ?? []));
  }
  return [...seen];
}
