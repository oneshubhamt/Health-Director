/* Dependency-free source-level smoke tests for Health Director. */
'use strict';

const fs = require('fs');
const path = require('path');

function runSmoke(html) {
  const checks = [];
  const check = (condition, label) => {
    if (!condition) throw new Error('FAIL: ' + label);
    checks.push(label);
  };

  check(html.includes('<title>Health Director</title>'), 'Document title is Health Director');
  check(html.includes('<h1>Health Director</h1>'), 'Primary heading is Health Director');
  check(html.includes("KEY='platelog.v1'"), 'Preserves platelog.v1 localStorage key');

  const scripts = [...html.matchAll(/<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/g)];
  const inlineScripts = scripts.filter((m) => !(m[1] && /\bsrc\s*=/.test(m[1])));
  check(inlineScripts.length === 1, 'Single inline application script block exists');

  for (const [, , body] of inlineScripts) {
    const trimmed = body.trim();
    if (trimmed) new Function(trimmed);
  }
  checks.push('Inline script parses without syntax errors');

  const bodyBeforeScript = html.split('<script>')[0];
  const ids = [...bodyBeforeScript.matchAll(/\bid=(?:"([^"]+)"|'([^']+)')/g)].map((m) => m[1] || m[2]);
  check(ids.length > 0 && ids.length === new Set(ids).size, 'Static HTML IDs are unique');

  const requiredIds = ['p-today', 'p-train', 'p-lifts', 'p-body', 'p-more', 'nav', 'fab', 'rest', 'veil', 'mveil', 'toast', 'wel', 'wbar'];
  for (const id of requiredIds) {
    check(ids.includes(id), `Required landmark #${id} present`);
  }

  for (const tab of ['today', 'lifts', 'body', 'more']) {
    check(html.includes(`data-t="${tab}"`), `Nav tab "${tab}" present`);
  }

  return checks;
}

const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const passed = runSmoke(html);
console.log(`Health Director smoke checks passed (${passed.length}):`);
for (const label of passed) {
  console.log(' - ' + label);
}
