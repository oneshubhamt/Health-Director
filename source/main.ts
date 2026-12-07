/**
 * The app's entry: the composition root, the one module that may wire the data layer to the rest.
 * It starts after the early boot script has set up the page's root element.
 */

import { readFirstPaint } from './ui/kit/first-paint.ts';
import { renderShell } from './ui/shell.ts';

const container = document.getElementById('app');
if (container === null) throw new Error('The page has no #app element.');
renderShell(container, readFirstPaint(document.documentElement).lang);
