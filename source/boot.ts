/**
 * The early boot script (BUILD §2). The build inlines it in the page's head, so it runs before the
 * first paint and before anything opens storage. It reads the startup mirror, puts the person's
 * language, theme, size, presentation and profile scope onto the page's root element, and stops.
 * It must stay small (`PRODUCTION_LIMITS.bootScriptMaxBytes`).
 */

import { readStartupMirror } from './data/startup-mirror.ts';
import { planFirstPaint } from './core/first-paint.ts';
import { applyFirstPaint } from './ui/kit/first-paint.ts';

applyFirstPaint(document.documentElement, planFirstPaint(readStartupMirror()));
