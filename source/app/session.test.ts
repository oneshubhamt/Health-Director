/**
 * Running commands for a person (DATA §1–2): undo restores, within its few seconds and never over newer
 * work; the mirror follows a changed setting; persistent storage is asked for at the first real save;
 * errors are noted for diagnostics without content.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCAL_STORAGE_KEYS } from '../../contracts/canonical-identities.ts';
import { RULES } from '../core/rules.ts';
import { decodeStartupMirror } from '../domain/startup-mirror.ts';
import { PROFILE_FORMAT, type ProfileEntry } from '../domain/profile.ts';
import { StorageRefused, type Command } from '../domain/store.ts';
import { instantText } from '../domain/time.ts';
import { NOTE } from '../../tests/fixtures/kinds.ts';
import { FakeBrowser, FakePersistence } from '../../tests/browser/fake-browser.ts';
import { snapshot, withPerson, type Opened } from '../../tests/browser/setup.ts';
import { choosePresentation, setScale, setSetting } from './commands.ts';
import { ErrorLog } from './diagnostics.ts';
import { Session } from './session.ts';

function sessionFor(opened: Opened, errors = new ErrorLog()): Session {
  const profile: ProfileEntry = {
    id: opened.profile,
    kind: 'profile',
    v: PROFILE_FORMAT.current,
    at: instantText(opened.browser.clock.now),
    name: 'Maa',
  };
  return new Session({ storage: opened.storage, person: opened.person, profile, now: () => opened.browser.clock.now, errors });
}

const addNote = (text: string): Command<string> => ({
  name: 'add note',
  run: async (tx) => Promise.resolve(tx.create(NOTE, { text }).id),
});

function mirrorTheme(browser: FakeBrowser): string | null {
  const reading = decodeStartupMirror(browser.localStorage.getItem(LOCAL_STORAGE_KEYS.startupMirror));
  return reading.status === 'read' ? reading.mirror.theme : null;
}

describe('undo', () => {
  it('restores: adding then undoing leaves no trace of the content', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    const before = await opened.person.read((tx) => tx.list(NOTE));
    await session.run('Note added', addNote('one'));
    assert.equal(session.undo.offer(opened.browser.clock.now)?.label, 'Note added');
    assert.equal(await session.undoLast(), true);
    const after = await opened.person.read((tx) => tx.list(NOTE));
    assert.deepEqual(after, before);
  });

  it('restores a setting, and the mirror follows it both ways', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    await session.run('Dark', setSetting('theme', 'dark'));
    assert.equal(mirrorTheme(opened.browser), 'dark');
    await session.undoLast();
    assert.equal((await opened.person.read((tx) => tx.setting('theme')))?.value, 'auto');
    assert.equal(mirrorTheme(opened.browser), 'auto');
  });

  it(`is offered for ${String(RULES.undoSeconds)} seconds, then the record itself is corrected instead`, async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    await session.run('Note added', addNote('one'));
    opened.browser.clock.advance({ seconds: RULES.undoSeconds - 1 });
    assert.notEqual(session.undo.offer(opened.browser.clock.now), null);
    opened.browser.clock.advance({ seconds: 1 });
    assert.equal(session.undo.offer(opened.browser.clock.now), null);
    assert.equal(await session.undoLast(), false);
    assert.equal((await opened.person.read((tx) => tx.list(NOTE))).entries.length, 1);
  });

  it('never overwrites newer work: undo is refused, and nothing changes, if the entry changed since', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    const { result: id } = await session.run('Note added', addNote('one'));
    const note = await opened.person.read((tx) => tx.get(NOTE, id));
    assert.ok(note !== null);
    await opened.person.write({ name: 'other tab edits', run: async (tx) => tx.replace(NOTE, note, { text: 'edited elsewhere' }) });
    const before = await snapshot(opened.browser, opened.profile);
    await assert.rejects(session.undoLast(), (error: unknown) => error instanceof StorageRefused && error.reason === 'stale');
    assert.equal(await snapshot(opened.browser, opened.profile), before);
  });

  it('keeps the earlier offer when a command changed nothing', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    await session.run('Dark', setSetting('theme', 'dark'));
    await session.run('Dark again', setSetting('theme', 'dark'));
    assert.equal(session.undo.offer(opened.browser.clock.now)?.label, 'Dark');
  });
});

describe('a session', () => {
  it('asks for persistent storage at the first real save, once', async () => {
    const persistence = new FakePersistence(true);
    const opened = await withPerson(undefined, new FakeBrowser({ persistence }));
    const session = sessionFor(opened);
    assert.equal(session.persistence, 'not-asked');
    await session.run('Same', setSetting('lang', 'hi'));
    assert.equal(persistence.asked, 0, 'a command that changed nothing is not a save');
    await session.run('Note', addNote('one'));
    await session.run('Note', addNote('two'));
    assert.equal(persistence.asked, 1);
    assert.equal(session.persistence, 'granted');
  });

  it('keeps the text size within the rules', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    await session.run('Bigger', setScale(9));
    assert.equal((await opened.person.read((tx) => tx.setting('scale')))?.value, RULES.textScaleMax);
  });

  it('notes a failed command for diagnostics, by its name and reason only, and passes the error on', async () => {
    const opened = await withPerson();
    const errors = new ErrorLog();
    const session = sessionFor(opened, errors);
    const secret = 'my private note '.repeat(20);
    await assert.rejects(session.run('Note', addNote(secret)), StorageRefused);
    const notes = errors.list();
    assert.equal(notes.length, 1);
    assert.deepEqual({ where: notes[0]?.where, name: notes[0]?.name, reason: notes[0]?.reason }, { where: 'add note', name: 'StorageRefused', reason: 'invalid' });
    assert.ok(!JSON.stringify(notes).includes('private'));
  });
});

describe('moving to another presentation', () => {
  it('sets the presentation and its text size in one write, which one undo puts back', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    const original = await session.settings();
    assert.ok(original !== null);
    const counter = await opened.person.counter();
    assert.deepEqual([original.presentation, original.scale], ['simple', RULES.simpleScale]);
    const written = await session.run('Screens changed', choosePresentation('gym', RULES.textScaleMin));
    assert.deepEqual(written.changes.map((change) => change.id).sort(), ['presentation', 'scale']);
    assert.equal(await opened.person.counter(), counter + 1, 'one batch');
    const settings = await session.settings();
    assert.deepEqual([settings?.presentation, settings?.scale], ['gym', RULES.textScaleMin]);
    assert.equal(await session.undoLast(), true);
    const restored = await session.settings();
    assert.deepEqual([restored?.presentation, restored?.scale], [original.presentation, original.scale]);
    assert.equal(await opened.person.counter(), counter + 2, 'undo is a write of its own');
  });

  it('writes nothing for a setting already at its value, and keeps a size within the bounds', async () => {
    const opened = await withPerson();
    const session = sessionFor(opened);
    const now = await session.settings();
    assert.ok(now !== null);
    const same = await session.run('Screens changed', choosePresentation(now.presentation, now.scale));
    assert.deepEqual(same.changes, []);
    await session.run('Screens changed', choosePresentation('gym', RULES.textScaleMax * 3));
    assert.equal((await session.settings())?.scale, RULES.textScaleMax);
  });
});
