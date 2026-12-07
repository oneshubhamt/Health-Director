/**
 * The type gate (BUILD §2). Lists every first-party file and fails on:
 * - a TypeScript file that its home compiler project does not include (nothing slips in unchecked);
 * - a JavaScript file outside legacy/ (first-party code is TypeScript);
 * - a comment that switches a type or lint check off;
 * - any compiler error in the pure, browser, service-worker or node project.
 * legacy/ is admitted through its own project and type-checked by "npm run legacy:verify".
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  JAVASCRIPT_ALLOWED,
  NEW_PROJECTS,
  PROJECTS,
  findSuppressions,
  findUnadmitted,
  readProjectGraph,
  type AdmissionProblem,
  type ProjectId,
} from '../tools/projects.ts';
import { JS_FILE, ROOT, TS_FILE, binPath, listFirstPartyFiles, runAsync } from '../tools/repo.ts';

const files = listFirstPartyFiles();
const tsFiles = files.filter((file) => TS_FILE.test(file));
const problems: AdmissionProblem[] = [];

for (const file of files) {
  if (JS_FILE.test(file) && !file.startsWith('legacy/') && !JAVASCRIPT_ALLOWED.has(file)) {
    problems.push({ file, problem: 'is JavaScript; first-party code is TypeScript' });
  }
}
for (const file of tsFiles) {
  if (file.startsWith('legacy/')) continue;
  problems.push(...findSuppressions(file, fs.readFileSync(path.join(ROOT, file), 'utf8')));
}

const listed = new Map<ProjectId, ReadonlySet<string>>();
for (const project of PROJECTS) {
  listed.set(project.id, new Set(readProjectGraph(project.config).files));
}
problems.push(...findUnadmitted(tsFiles, listed));

if (problems.length > 0) {
  console.error('The type gate found files it cannot admit:');
  for (const { file, problem } of problems) console.error(`  - ${file} ${problem}`);
  process.exit(1);
}

// The four projects are independent, so the native compiler checks them side by side.
const tsc = binPath('tsc');
const results = await Promise.all(
  NEW_PROJECTS.map(async (project) => ({ project, result: await runAsync(tsc, ['-p', project.config]) })),
);
const failed: string[] = [];
for (const { project, result } of results) {
  if (result.status !== 0) {
    failed.push(project.id);
    console.error(`${project.id} (${project.config}):\n${result.stdout}${result.stderr}`);
  }
}
if (failed.length > 0) {
  console.error(`Type errors in: ${failed.join(', ')}`);
  process.exit(1);
}

console.log(
  JSON.stringify({
    status: 'PASS',
    gate: 'typecheck',
    projects: NEW_PROJECTS.map((project) => project.id),
    admittedFiles: tsFiles.length,
    legacyFiles: tsFiles.filter((file) => file.startsWith('legacy/')).length,
  }),
);
