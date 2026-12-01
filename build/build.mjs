import fs from 'node:fs';
import path from 'node:path';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build as esbuild, transform as esbuildTransform } from 'esbuild';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const CSS_MARKER = '<!-- HD:CSS -->';
export const JS_MARKER = '<!-- HD:JS -->';

const REQUIRED_IDS = [
  'p-today',
  'p-train',
  'p-lifts',
  'p-body',
  'p-more',
  'nav',
  'fab',
  'rest',
  'veil',
  'mveil',
  'toast',
  'wel',
  'wbar',
];

const REQUIRED_TABS = ['today', 'lifts', 'body', 'more'];

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function parseArgs(argv) {
  let verify = false;
  let rootDir = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--verify') {
      verify = true;
    } else if (arg === '--root') {
      const next = argv[i + 1];
      invariant(next, 'Missing path after --root.');
      rootDir = path.resolve(next);
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return { verify, rootDir };
}

function preserveStorageKeyLiteral(js) {
  if (js.includes("KEY='platelog.v1'")) return js;
  const pattern = /\b(var|const|let)\s+KEY\s*=\s*(['"])platelog\.v1\2/u;
  if (pattern.test(js)) {
    return js.replace(pattern, "$1 KEY='platelog.v1'");
  }
  return js;
}

function validateOutputHtml(html) {
  invariant(!/<!--\s*HD:[A-Z_]+\s*-->/.test(html), 'Unresolved Health Director build marker in generated HTML.');
  invariant(html.includes('<title>Health Director</title>'), 'Generated HTML must include <title>Health Director</title>.');
  invariant(html.includes('<h1>Health Director</h1>'), 'Generated HTML must include <h1>Health Director</h1>.');
  invariant(html.includes("KEY='platelog.v1'"), "Generated HTML must preserve literal KEY='platelog.v1'.");

  const scripts = [...html.matchAll(/<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/g)];
  const inlineScripts = scripts.filter((match) => !(match[1] && /\bsrc\s*=/.test(match[1])));
  invariant(inlineScripts.length === 1, `Expected 1 inline <script> block, found ${inlineScripts.length}.`);

  const scriptSplits = html.split('<script>');
  invariant(scriptSplits.length === 2, 'Generated HTML must contain exactly one bare <script> opening tag.');

  const bodyBeforeScript = scriptSplits[0];
  const ids = [...bodyBeforeScript.matchAll(/\bid=(?:"([^"]+)"|'([^']+)')/g)].map(
    (match) => match[1] || match[2],
  );
  invariant(ids.length > 0 && ids.length === new Set(ids).size, 'Static HTML IDs must be unique.');
  for (const id of REQUIRED_IDS) {
    invariant(ids.includes(id), `Required landmark #${id} is missing in generated HTML.`);
  }
  for (const tab of REQUIRED_TABS) {
    invariant(html.includes(`data-t="${tab}"`), `Required nav tab data-t="${tab}" is missing.`);
  }
}

export async function renderBuild({ rootDir = DEFAULT_ROOT } = {}) {
  const sourceDir = path.join(rootDir, 'source');
  const htmlPath = path.join(sourceDir, 'app.html');
  const cssPath = path.join(sourceDir, 'styles.css');
  const entryPath = path.join(sourceDir, 'main.ts');

  invariant(fs.existsSync(htmlPath), `Missing HTML shell template: ${htmlPath}`);
  invariant(fs.existsSync(cssPath), `Missing stylesheet source: ${cssPath}`);
  invariant(fs.existsSync(entryPath), `Missing TypeScript entrypoint: ${entryPath}`);

  const shell = fs.readFileSync(htmlPath, 'utf8');
  invariant(
    shell.split(CSS_MARKER).length === 2,
    `source/app.html must contain exactly one "${CSS_MARKER}" marker.`,
  );
  invariant(
    shell.split(JS_MARKER).length === 2,
    `source/app.html must contain exactly one "${JS_MARKER}" marker.`,
  );

  const rawCss = fs.readFileSync(cssPath, 'utf8');
  invariant(!/<\/style/i.test(rawCss), 'source/styles.css must not contain </style>.');
  const cssTransform = await esbuildTransform(rawCss, {
    loader: 'css',
    charset: 'utf8',
    minify: false,
    logLevel: 'silent',
  });
  const css = cssTransform.code.trim();
  invariant(css.length > 0, 'Compiled CSS output is empty.');
  invariant(!/<\/style/i.test(css), 'Compiled CSS must not contain </style>.');

  const jsResult = await esbuild({
    absWorkingDir: rootDir,
    entryPoints: [entryPath],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    minify: false,
    logLevel: 'silent',
  });

  invariant(jsResult.outputFiles.length === 1, 'Expected single bundled JS output from esbuild.');
  let js = preserveStorageKeyLiteral(jsResult.outputFiles[0].text.trim());
  invariant(js.length > 0, 'Bundled JavaScript output is empty.');
  invariant(!/<\/script/i.test(js), 'Bundled JavaScript must not contain </script>.');
  invariant(
    js.includes("KEY='platelog.v1'"),
    "Bundled JavaScript must expose KEY='platelog.v1' (export const KEY = 'platelog.v1' from a single module).",
  );

  new Script(js, { filename: 'source/main.ts' });

  let html = shell
    .replace(CSS_MARKER, () => `<style>\n${css}\n</style>`)
    .replace(JS_MARKER, () => `<script>\n${js}\n</script>`);
  if (!html.endsWith('\n')) html += '\n';

  validateOutputHtml(html);

  return {
    html,
    cssBytes: Buffer.byteLength(css, 'utf8'),
    jsBytes: Buffer.byteLength(js, 'utf8'),
    htmlBytes: Buffer.byteLength(html, 'utf8'),
  };
}

export async function writeBuild({ rootDir = DEFAULT_ROOT } = {}) {
  const rendered = await renderBuild({ rootDir });
  const outPath = path.join(rootDir, 'index.html');
  fs.writeFileSync(outPath, rendered.html, 'utf8');
  return {
    outPath,
    ...rendered,
  };
}

export async function verifyBuild({ rootDir = DEFAULT_ROOT } = {}) {
  const outPath = path.join(rootDir, 'index.html');
  invariant(fs.existsSync(outPath), `Generated index.html is missing at ${outPath}. Run "npm run build" first.`);
  const actual = fs.readFileSync(outPath, 'utf8');
  const rendered = await renderBuild({ rootDir });
  invariant(
    actual === rendered.html,
    'Health Director/index.html differs from source/ build output. Run "npm run build" to regenerate.',
  );
  return {
    outPath,
    ...rendered,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { verify, rootDir } = parseArgs(process.argv.slice(2));
  if (verify) {
    const res = await verifyBuild({ rootDir });
    console.log(
      JSON.stringify({
        status: 'PASS',
        gate: 'build-verify',
        output: path.relative(rootDir, res.outPath) || 'index.html',
        htmlBytes: res.htmlBytes,
        cssBytes: res.cssBytes,
        jsBytes: res.jsBytes,
      }),
    );
  } else {
    const res = await writeBuild({ rootDir });
    console.log(
      JSON.stringify({
        status: 'PASS',
        gate: 'build',
        output: path.relative(rootDir, res.outPath) || 'index.html',
        htmlBytes: res.htmlBytes,
        cssBytes: res.cssBytes,
        jsBytes: res.jsBytes,
      }),
    );
  }
}
