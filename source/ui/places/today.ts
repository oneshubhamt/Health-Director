/**
 * Today (PLAN §5–8): the sections the presentation names, in its order. Each section says what it will
 * hold until the package that brings its content (`sections.ts`).
 */

import { el, heading } from '../kit/dom.ts';
import { labelOf } from './registry.ts';
import type { Screen } from './screen.ts';
import { SECTIONS } from './sections.ts';

export const today: Screen = {
  render(target, view) {
    const { words, preset } = view;
    target.append(heading(words[preset.todayHeading ?? labelOf('today', preset)]));
    for (const id of preset.today) {
      const entry = SECTIONS[id];
      const titleId = `section-${id}`;
      target.append(
        el('section', { class: 'section', 'data-section': id, 'aria-labelledby': titleId }, [
          el('h2', { id: titleId }, [words[entry.title]]),
          el('p', { class: 'muted' }, [words[entry.line]]),
        ]),
      );
    }
  },
};
