/** Fails unless the running Node, npm and tools are exactly the pinned ones (BUILD §2). */

import { DEV_DEPENDENCIES, TOOLCHAIN } from '../contracts/dependency-inventory.ts';
import { toolchainProblems } from '../tools/toolchain.ts';

const problems = toolchainProblems();
if (problems.length > 0) {
  console.error('The toolchain is not the pinned one:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('Use Node 26.12.1 (nvm install 26.12.1) with npm 12.2.1, then run "npm ci".');
  process.exit(1);
}
console.log(
  JSON.stringify({
    status: 'PASS',
    gate: 'toolchain',
    node: TOOLCHAIN.node,
    npm: TOOLCHAIN.npm,
    tools: Object.fromEntries(Object.entries(DEV_DEPENDENCIES).map(([name, d]) => [name, d.version])),
  }),
);
