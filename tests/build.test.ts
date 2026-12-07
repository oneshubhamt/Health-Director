/**
 * The build (BUILD §2): the page carries the early boot script inline and first, loads nothing from
 * elsewhere, takes its words from the word list, and comes out the same every time.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { RUNTIME_DEPENDENCIES } from '../contracts/dependency-inventory.ts';
import { PRODUCTION_LIMITS } from '../contracts/production-limits.ts';
import { en } from '../source/ui/kit/words/en.ts';
import { buildApp, buildBoot, validatePage } from '../tools/build-app.ts';
import { makeScratchDir } from '../tools/repo.ts';

const scratch = makeScratchDir('build-test');
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

const first = await buildApp({ outDir: path.join(scratch, 'first') });
const second = await buildApp({ outDir: path.join(scratch, 'second') });
const page = fs.readFileSync(path.join(first.outDir, first.page), 'utf8');
const boot = await buildBoot();

describe('the built app', () => {
  it('comes out byte for byte the same from the same source', () => {
    assert.deepEqual(first.files, second.files);
    for (const file of first.files) {
      assert.ok(
        fs.readFileSync(path.join(first.outDir, file.path)).equals(fs.readFileSync(path.join(second.outDir, file.path))),
        file.path,
      );
    }
  });

  it('inlines the boot script first in the head, within its size limit', () => {
    assert.ok(page.includes(`<script>${boot}</script>`));
    assert.ok(first.bootBytes <= PRODUCTION_LIMITS.bootScriptMaxBytes);
    assert.doesNotThrow(() => {
      validatePage(page, boot);
    });
  });

  it("takes the page's title from the word list", () => {
    assert.ok(page.includes(`<title>${en['app.name']}</title>`));
  });

  it('lists the page, its stylesheet and the entry as the shell, all of which exist', () => {
    assert.ok(first.shell.includes('index.html'));
    assert.ok(first.shell.includes(first.stylesheet));
    assert.ok(first.shell.includes(first.entry));
    for (const file of first.shell) assert.ok(fs.existsSync(path.join(first.outDir, file)), file);
  });

  it('refuses a page that loads anything from elsewhere, or runs another inline script', () => {
    const cdn = page.replace('</head>', '<script src="https://cdn.example.com/x.js"></script></head>');
    assert.throws(() => {
      validatePage(cdn, boot);
    }, /CDN/u);
    const protocolRelative = page.replace('</head>', '<link rel="icon" href="//cdn.example.com/i.png" /></head>');
    assert.throws(() => {
      validatePage(protocolRelative, boot);
    }, /CDN/u);
    const extraInline = page.replace('</head>', '<script>1</script></head>');
    assert.throws(() => {
      validatePage(extraInline, boot);
    }, /only inline script/u);
  });

  it('ships only this repository\'s own code: no package reaches the page', () => {
    assert.ok(first.inputs.includes('source/boot.ts') && first.inputs.includes('source/main.ts'));
    const packages = first.inputs.filter((input) => input.includes('node_modules/'));
    assert.deepEqual(packages, Object.keys(RUNTIME_DEPENDENCIES));
    for (const input of first.inputs) {
      assert.match(input, /^(?:source|contracts|content)\//u, `${input} is first-party app code`);
      assert.doesNotMatch(input, /\.test\.ts$/u, `${input} is not a test`);
    }
  });

  it('refuses to build anywhere but dist or .tmp', async () => {
    await assert.rejects(buildApp({ outDir: 'source' }), /Refusing to build/u);
  });
});
