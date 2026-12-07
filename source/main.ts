/**
 * The app's entry, which the page loads after the early boot script has set up its root element.
 *
 * The app uses Temporal for every date and time (owner, 7 Dec 2026). The composition root is imported
 * here directly, so it arrives with the entry as part of the app shell, but it only starts once
 * Temporal is there: a browser without it (older Safari on iPhone and iPad) first fetches the fallback
 * chunk. A browser that has it never fetches the fallback. If the fallback cannot be fetched, start-up's
 * capability check names Temporal as missing rather than leave the page blank.
 */

import { start } from './root.ts';

if (!Reflect.has(globalThis, 'Temporal')) await import('./temporal-fallback.ts').catch(() => null);
await start();
