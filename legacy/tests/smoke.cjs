/* Dependency-free source & compiled-bundle smoke tests for Health Director. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

const REQUIRED_PRIMARY_IDS = [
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

const REQUIRED_INTERACTIVE_IDS = [
  'bv',
  'dt',
  'fl',
  'th',
  'plan',
  'lq',
  'grid',
  'body',
  'std',
  'rt',
  'form',
  'sf',
  'fn',
  'gwrap',
  'fg',
  'lw',
  'fw',
  'fr',
  'frpe',
  'ft',
  'pl',
  'fnote',
  'fd',
  'done',
  'add',
  'ms',
  'wb',
  'wn',
  'wqt',
  'wau',
  'wq',
  'wi',
];

const REQUIRED_TABS = ['today', 'lifts', 'body', 'more'];

function runSmoke(html) {
  const checks = [];
  const check = (condition, label) => {
    if (!condition) throw new Error('FAIL: ' + label);
    checks.push(label);
  };

  check(html.includes('<title>Health Director</title>'), 'Document title is Health Director');
  check(html.includes('<h1>Health Director</h1>'), 'Primary heading is Health Director');
  check(html.includes("KEY='platelog.v1'"), 'Preserves platelog.v1 localStorage key');
  check(!/<!--\s*HD:[A-Z_]+\s*-->/.test(html), 'No unresolved HD build markers remain');

  check(
    html.includes('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap'),
    'Space Grotesk stylesheet link preserved',
  );
  check(
    html.includes('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'),
    'Chart.js CDN script tag preserved',
  );

  const styles = [...html.matchAll(/<style(?:\s+([^>]*))?>([\s\S]*?)<\/style>/g)];
  check(styles.length === 1 && styles[0][2].trim().length > 0, 'Single non-empty inline stylesheet exists');
  check(!/<\/style/i.test(styles[0][2]), 'Inline stylesheet has no closing style tag leak');

  const scripts = [...html.matchAll(/<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/g)];
  const externalScripts = scripts.filter((m) => m[1] && /\bsrc\s*=/.test(m[1]));
  const inlineScripts = scripts.filter((m) => !(m[1] && /\bsrc\s*=/.test(m[1])));
  check(externalScripts.length === 1, 'Single external Chart.js script tag exists');
  check(inlineScripts.length === 1, 'Single inline application script block exists');
  check(
    html.split('<script>').length === 2 && html.split('</script>').length === 3,
    'Exact script tag framing without embedded closing script tags',
  );

  const inlineBody = inlineScripts[0][2].trim();
  check(inlineBody.length > 0, 'Inline application script is non-empty');

  new Function(inlineBody);
  new vm.Script(inlineBody, { filename: 'index.html' });
  checks.push('Inline script parses without syntax errors');

  check(inlineBody.includes('(() => {'), 'Inline script is bundled as a classic IIFE');
  check(
    !/^\s*(?:import|export)\s+(?:type\b|\{|\*|const\b|let\b|var\b|function\b|class\b|default\b|interface\b)/m.test(
      inlineBody,
    ),
    'Inline script has no unbundled ES module import/export leaks',
  );
  check(
    !/^\s*(?:interface|type)\s+[A-Z]\w*\s*(?:=|\{)/m.test(inlineBody) &&
      !/\bas\s+const\b/.test(inlineBody) &&
      !/:\s*(?:MuscleGroup|ParentCategory|BodyRegion|WeightUnit|ThemeMode|BiologicalSex|LiftMetricKey|BodyMetricKey|NavTab|AppState|AppRuntime|WorkoutLog|ExerciseData|BodyEntry|PlanDay|AggPoint)\b/.test(
        inlineBody,
      ),
    'Inline script has no raw TypeScript syntax leaks',
  );

  const bodyBeforeScript = html.split('<script>')[0];
  const ids = [...bodyBeforeScript.matchAll(/\bid=(?:"([^"]+)"|'([^']+)')/g)].map((m) => m[1] || m[2]);
  check(ids.length > 0 && ids.length === new Set(ids).size, 'Static HTML IDs are unique');

  for (const id of REQUIRED_PRIMARY_IDS) {
    check(ids.includes(id), `Required landmark #${id} present`);
  }

  const missingInteractive = REQUIRED_INTERACTIVE_IDS.filter((id) => !ids.includes(id));
  check(
    missingInteractive.length === 0,
    `All ${REQUIRED_INTERACTIVE_IDS.length} interactive DOM IDs and SVG filter #bv present`,
  );

  for (const tab of REQUIRED_TABS) {
    check(html.includes(`data-t="${tab}"`), `Nav tab "${tab}" present`);
  }

  return checks;
}

async function runSourceChecks(rootDir, html) {
  const checks = [];
  const check = (condition, label) => {
    if (!condition) throw new Error('FAIL: ' + label);
    checks.push(label);
  };

  const sourceDir = path.join(rootDir, 'source');
  if (!fs.existsSync(sourceDir)) {
    return checks;
  }

  const appHtmlPath = path.join(sourceDir, 'app.html');
  const stylesPath = path.join(sourceDir, 'styles.css');
  const mainTsPath = path.join(sourceDir, 'main.ts');

  check(fs.existsSync(appHtmlPath), 'Canonical source/app.html exists');
  const shell = fs.readFileSync(appHtmlPath, 'utf8');
  check(shell.split('<!-- HD:CSS -->').length === 2, 'source/app.html contains exactly one CSS marker');
  check(shell.split('<!-- HD:JS -->').length === 2, 'source/app.html contains exactly one JS marker');

  check(fs.existsSync(stylesPath), 'Canonical source/styles.css exists');
  const css = fs.readFileSync(stylesPath, 'utf8');
  check(css.trim().length > 0 && !/<\/style/i.test(css), 'source/styles.css is non-empty and safe');

  check(fs.existsSync(mainTsPath), 'Canonical source/main.ts entrypoint exists');

  const buildPath = path.join(rootDir, 'build', 'build.mjs');
  // esbuild is installed at the repository root, above legacy/; resolve it the way Node does.
  let esbuildFound = false;
  try {
    require.resolve('esbuild/package.json', { paths: [rootDir] });
    esbuildFound = true;
  } catch {
    esbuildFound = false;
  }
  if (fs.existsSync(buildPath) && esbuildFound) {
    const prevCwd = process.cwd();
    let rendered;
    try {
      if (prevCwd !== rootDir) process.chdir(rootDir);
      const { renderBuild } = await import(pathToFileURL(buildPath).href);
      rendered = await renderBuild({ rootDir });
    } finally {
      if (process.cwd() !== prevCwd) process.chdir(prevCwd);
    }
    check(html === rendered.html, 'index.html matches fresh build from source/');
  }

  return checks;
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const htmlPath = path.join(rootDir, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const passed = [...runSmoke(html), ...(await runSourceChecks(rootDir, html))];
  console.log(`Health Director smoke checks passed (${passed.length}):`);
  for (const label of passed) {
    console.log(' - ' + label);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  });
}

module.exports = { runSmoke, runSourceChecks };
