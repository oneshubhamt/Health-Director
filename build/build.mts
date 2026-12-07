/** Builds the app into dist/ (never committed). */

import { buildApp } from '../tools/build-app.ts';

const built = await buildApp({ outDir: 'dist' });
console.log(
  JSON.stringify({
    status: 'PASS',
    gate: 'build',
    output: 'dist',
    bootBytes: built.bootBytes,
    files: built.files,
  }),
);
