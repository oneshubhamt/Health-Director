/**
 * Copy diagnostics (BUILD §2): plain text for whoever is helping, with no content in it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { StorageRefused } from '../domain/store.ts';
import { NOTE } from '../../tests/fixtures/kinds.ts';
import { rawPut, withPerson } from '../../tests/browser/setup.ts';
import { diagnosticsText, ErrorLog } from './diagnostics.ts';

describe('copy diagnostics', () => {
  it('says how storage stands, counts per kind and the errors, and holds no names, notes or profile ids', async () => {
    const { browser, person, profile } = await withPerson();
    const { result: note } = await person.write({ name: 'add', run: async (tx) => Promise.resolve(tx.create(NOTE, { text: 'Secret note about Maa' })) });
    await rawPut(browser, profile, 'records', [{ ...note, id: '00000000-0000-4000-8000-0000000000aa', v: 3, text: 'Newer secret' }]);
    const errors = new ErrorLog();
    errors.record('add note', new StorageRefused('stale', `The note ${note.id} changed`), browser.clock.now);
    errors.record('start-up', new TypeError('Maa failed'), browser.clock.now);

    const text = diagnosticsText({
      release: 'unreleased',
      at: browser.clock.now,
      start: 'ready',
      mirror: 'read',
      mirrorRepair: 'kept',
      device: { type: 'iphone', browser: 'safari' },
      access: person.access,
      persistence: 'granted',
      counter: await person.counter(),
      census: await person.census(),
      errors: errors.list(),
    });

    assert.match(text, /^SwasthOS diagnostics\n/u);
    assert.match(text, /Device: iphone · safari/u);
    assert.match(text, /Change counter: 2/u);
    assert.match(text, /Counts: setting 5, test-note 1/u);
    assert.match(text, /Held \(newer or unreadable\): 1\n {2}test-note · format 3 · newer-format/u);
    assert.match(text, /add note · StorageRefused · stale/u);
    assert.match(text, /start-up · TypeError/u);
    for (const content of ['Secret', 'secret', 'Maa', 'maa', profile, note.id]) {
      assert.ok(!text.includes(content), `diagnostics must not hold ${content}`);
    }
  });

  it(`keeps only the last ${String(PRODUCTION_LIMITS.diagnosticsErrors)} errors`, () => {
    const errors = new ErrorLog();
    const at = Temporal.Instant.from('2026-12-07T05:30:00Z');
    for (let index = 0; index < PRODUCTION_LIMITS.diagnosticsErrors + 25; index += 1) errors.record(`step ${String(index)}`, new Error('x'), at);
    const list = errors.list();
    assert.equal(list.length, PRODUCTION_LIMITS.diagnosticsErrors);
    assert.equal(list[0]?.where, 'step 25');
  });
});
