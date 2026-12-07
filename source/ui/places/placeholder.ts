/**
 * A place whose content a later package brings: its name, and one line saying what it will hold.
 */

import { el, heading } from '../kit/dom.ts';
import type { ScreenId } from '../kit/routes.ts';
import type { TextKey } from '../kit/words/words.ts';
import { labelOf } from './registry.ts';
import type { Screen } from './screen.ts';

export function placeholder(screen: ScreenId, line: TextKey): Screen {
  return {
    render(target, view) {
      target.append(heading(view.words[labelOf(screen, view.preset)]), el('p', { class: 'muted' }, [view.words[line]]));
    },
  };
}
