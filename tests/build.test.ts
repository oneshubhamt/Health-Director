/**
 * The build (BUILD §2): the page carries the early boot script inline and first, loads nothing from
 * elsewhere, takes its words from the word list, and comes out the same every time.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { RUNTIME_DEPENDENCIES, TRANSITIVE_DEPENDENCIES } from '../contracts/dependency-inventory.ts';
import { PRODUCTION_LIMITS } from '../contracts/production-limits.ts';
import { en } from '../source/ui/kit/words/en.ts';
import { buildApp, buildBoot, validatePage } from '../tools/build-app.ts';
import { packageOf } from '../tools/layers.ts';
import { makeScratchDir } from '../tools/repo.ts';

/** The packages whose code may reach the browser: the runtime dependencies and what they ship. */
const SHIPPABLE = new Set([
  ...Object.keys(RUNTIME_DEPENDENCIES),
  ...Object.entries(TRANSITIVE_DEPENDENCIES)
    .filter(([, dependency]) => dependency.ships)
    .map(([name]) => name),
]);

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

  it("ships this repository's own code, and a package only as a declared fallback", () => {
    assert.ok(first.inputs.includes('source/boot.ts') && first.inputs.includes('source/main.ts'));
    for (const input of first.inputs) {
      const name = packageOf(input);
      if (name === null) {
        assert.match(input, /^(?:source|contracts|content)\//u, `${input} is first-party app code`);
        assert.doesNotMatch(input, /\.test\.ts$/u, `${input} is not a test`);
      } else {
        assert.ok(SHIPPABLE.has(name), `${input} belongs to ${name}, which the inventory does not let ship`);
      }
    }
  });

  it('keeps every package out of the page and the shell: only the fallback chunk holds one', () => {
    const withPackages = first.chunks.filter((chunk) => chunk.inputs.some((input) => packageOf(input) !== null));
    assert.equal(withPackages.length, 1, 'one chunk holds the Temporal fallback');
    const [fallback] = withPackages;
    assert.ok(fallback !== undefined);
    assert.equal(fallback.inShell, false, 'the fallback is fetched only where Temporal is missing');
    assert.ok(fallback.inputs.includes(RUNTIME_DEPENDENCIES['temporal-polyfill'].importedBy));
    for (const input of fallback.inputs) {
      const name = packageOf(input);
      assert.ok(name === null ? input === 'source/temporal-fallback.ts' : SHIPPABLE.has(name), input);
    }
    assert.ok(fallback.inputs.some((input) => packageOf(input) === 'temporal-polyfill'));
  });

  it('puts all of the app but the fallback in the shell, so the shell budget measures the app itself', () => {
    const outside = first.chunks.filter((chunk) => !chunk.inShell);
    assert.deepEqual(
      outside.flatMap((chunk) => chunk.inputs.filter((input) => packageOf(input) === null)),
      ['source/temporal-fallback.ts'],
      'only the fallback is fetched later',
    );
    assert.ok(first.chunks.some((chunk) => chunk.inShell && chunk.inputs.includes('source/root.ts')), 'the composition root arrives with the entry');
  });

  it('refuses to build anywhere but dist or .tmp', async () => {
    await assert.rejects(buildApp({ outDir: 'source' }), /Refusing to build/u);
  });
});
