/**
 * The lint gate: oxlint with type-aware rules (rule 9), run once per compiler project over the files
 * that project is home to, with that project's type information. Warnings fail too.
 */

import { NEW_PROJECTS, homeProject } from '../tools/projects.ts';
import { TS_FILE, binPath, listFirstPartyFiles, run } from '../tools/repo.ts';

const tsFiles = listFirstPartyFiles().filter((file) => TS_FILE.test(file));
const oxlint = binPath('oxlint');
const failed: string[] = [];
let linted = 0;

for (const project of NEW_PROJECTS) {
  const files = tsFiles.filter((file) => homeProject(file) === project.id);
  if (files.length === 0) continue;
  linted += files.length;
  const result = run(oxlint, [
    '--type-aware',
    '--tsconfig',
    project.config,
    '--config',
    '.oxlintrc.json',
    '--deny-warnings',
    '--no-ignore',
    ...files,
  ]);
  if (result.status !== 0) {
    failed.push(project.id);
    console.error(`${project.id}:\n${result.stdout}${result.stderr}`);
  }
}

if (failed.length > 0) {
  console.error(`Lint failed in: ${failed.join(', ')}`);
  process.exit(1);
}
console.log(JSON.stringify({ status: 'PASS', gate: 'lint', lintedFiles: linted }));
