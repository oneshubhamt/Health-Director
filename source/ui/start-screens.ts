/**
 * What start-up found, in plain words (DATA §2), when it is not a person's app to show: a browser that
 * lacks something the app needs, several people and none chosen, data the browser removed, data that
 * cannot be opened, or settings that cannot be read. Each says what happened and what can be done.
 */

import { BROWSER_FEATURES, type BrowserFeatureId } from '../../contracts/browser-features.ts';
import type { StopReason } from '../app/start-up.ts';
import type { ProfileEntry } from '../domain/profile.ts';
import type { ProfileId } from '../domain/profile-id.ts';
import { button, el, heading } from './kit/dom.ts';
import type { TextKey, WordList } from './kit/words/words.ts';

const STOPPED: { readonly [K in StopReason]: TextKey } = {
  damaged: 'start.stopped.damaged',
  'old-layout': 'start.stopped.old-layout',
  blocked: 'start.stopped.blocked',
  unavailable: 'start.stopped.unavailable',
  missing: 'start.stopped.missing',
};

function show(container: HTMLElement, screen: string, words: WordList, title: TextKey, children: readonly Node[]): void {
  const main = el('main', { id: 'screen', 'data-screen': screen }, [heading(words[title]), ...children]);
  container.classList.remove('with-tabs');
  container.replaceChildren(main);
  document.title = words['app.name'];
}

function line(text: string): HTMLParagraphElement {
  return el('p', {}, [text]);
}

/** The start-up capability check found features missing (BUILD §2). */
export function showUnsupported(container: HTMLElement, words: WordList, missing: readonly BrowserFeatureId[]): void {
  const names = missing.map((id) => BROWSER_FEATURES[id]).join(', ');
  show(container, 'unsupported', words, 'unsupported.title', [line(words['unsupported.missing'](names)), line(words['unsupported.update'])]);
}

/** Several people on this device and none chosen: the person picks who is using it, from their names in order. */
export function showChoose(container: HTMLElement, words: WordList, profiles: readonly ProfileEntry[], choose: (id: ProfileId) => void): void {
  show(container, 'choose', words, 'start.choose', [
    el(
      'div',
      { class: 'big-choices' },
      [...profiles].sort((a, b) => a.name.localeCompare(b.name)).map((profile) =>
        button({ class: 'big', 'data-profile': profile.id }, [profile.name], () => {
          choose(profile.id);
        }),
      ),
    ),
  ]);
}

/** The browser removed data that existed here; until backups exist there is nothing to restore from. */
export function showCleared(container: HTMLElement, words: WordList, startAgain: () => void): void {
  show(container, 'cleared', words, 'start.cleared', [
    line(words['start.cleared.line']),
    button({ class: 'primary', id: 'start-again' }, [words['start.again']], startAgain),
  ]);
}

/** A database could not be opened; nothing was changed. */
export function showStopped(container: HTMLElement, words: WordList, reason: StopReason, retry: () => void): void {
  show(container, 'stopped', words, 'start.stopped', [line(words[STOPPED[reason]]), button({ class: 'primary', id: 'retry' }, [words['start.retry']], retry)]);
}

/** Start-up itself failed. */
export function showError(container: HTMLElement, words: WordList, retry: () => void): void {
  show(container, 'error', words, 'start.error', [button({ class: 'primary', id: 'retry' }, [words['start.retry']], retry)]);
}

/** The person's settings are held (a newer version wrote them) or incomplete: nothing is guessed. */
export function showSettingsProblem(container: HTMLElement, words: WordList, held: boolean): void {
  show(container, held ? 'settings-held' : 'settings-incomplete', words, held ? 'start.held' : 'start.incomplete', []);
}
