/**
 * The empty app shell: the app's name and one line saying it is being built. Package 1.3 replaces
 * it with the router and the first screens.
 */

import type { Language } from '../domain/choices.ts';
import { wordsFor } from './kit/words/words.ts';

export function renderShell(container: HTMLElement, lang: Language): void {
  const words = wordsFor(lang);
  const page = container.ownerDocument;
  const heading = page.createElement('h1');
  heading.textContent = words['app.name'];
  const status = page.createElement('p');
  status.textContent = words['shell.status'];
  container.replaceChildren(heading, status);
  page.title = words['app.name'];
}
