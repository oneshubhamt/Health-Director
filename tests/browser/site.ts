/**
 * The app as it ships, served for a real browser (BUILD §3: run the real thing): built into a scratch
 * folder, with the journeys' harness page beside it, served from 127.0.0.1 (which the browser treats
 * as secure, as it does the real host), and Chromium launched to open it. Used by the browser journeys
 * and by the tap-response budget's measurement.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium, type Browser } from 'playwright';
import { buildApp, type BuildResult } from '../../tools/build-app.ts';
import { ROOT, makeScratchDir, relativeTo } from '../../tools/repo.ts';

export interface Site {
  readonly origin: string;
  readonly browser: Browser;
  readonly built: BuildResult;
  close(): Promise<void>;
}

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

/** Builds the app (and the harness page, `harness.html`), serves it, and launches Chromium. */
export async function serveSite(name: string): Promise<Site> {
  const scratch = makeScratchDir(name);
  const site = path.join(scratch, 'site');
  const built = await buildApp({ outDir: relativeTo(ROOT, site) });
  await build({
    absWorkingDir: ROOT,
    entryPoints: ['tests/browser/harness.ts'],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    outfile: path.join(site, 'harness.js'),
    logLevel: 'silent',
  });
  fs.writeFileSync(
    path.join(site, 'harness.html'),
    '<!doctype html>\n<html lang="en">\n<meta charset="utf-8" />\n<title>Journeys</title>\n<script type="module" src="harness.js"></script>\n</html>\n',
    'utf8',
  );

  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1');
    if (pathname === '/favicon.ico') {
      response.writeHead(204).end();
      return;
    }
    const file = path.join(site, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(`${site}${path.sep}`) || type === undefined || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (address === null || typeof address !== 'object') throw new Error('The site has no address.');
  const browser = await chromium.launch();

  return {
    origin: `http://127.0.0.1:${String(address.port)}`,
    browser,
    built,
    close: async () => {
      await browser.close();
      await new Promise((resolve) => {
        server.close(resolve);
      });
      fs.rmSync(scratch, { recursive: true, force: true });
    },
  };
}
