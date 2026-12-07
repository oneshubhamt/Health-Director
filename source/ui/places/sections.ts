/**
 * Today's sections, registered once (PLAN §5): each with its heading, a line saying what it will hold,
 * and the data it needs. Presentations name them by id, in the order Today shows them. A section shown
 * by a presentation without numbers (Simple) uses `simple.` words only, which a test holds.
 *
 * The sections draw their real content from the packages that bring it: the workout cockpit, muscle map
 * and weekly plan with the Gym presentation (1.5–1.6), the slots and day with phase 2, nutrients with
 * phase 3. Until then each says what it will hold.
 */

import type { SectionId } from '../../domain/presentation.ts';
import type { TextKey } from '../kit/words/words.ts';
import type { StoreNeed } from './screen.ts';

export interface SectionEntry {
  readonly title: TextKey;
  readonly line: TextKey;
  readonly needs: readonly StoreNeed[];
}

export const SECTIONS: { readonly [K in SectionId]: SectionEntry } = {
  'day-strip': { title: 'simple.day-strip', line: 'simple.day-strip.line', needs: ['records', 'facts'] },
  'day-cards': { title: 'simple.day-cards', line: 'simple.day-cards.line', needs: ['records', 'facts'] },
  slots: { title: 'section.slots', line: 'section.slots.line', needs: ['records', 'facts'] },
  workout: { title: 'section.workout', line: 'section.workout.line', needs: ['records', 'facts'] },
  'muscle-map': { title: 'section.muscle-map', line: 'section.muscle-map.line', needs: ['facts'] },
  'week-plan': { title: 'section.week-plan', line: 'section.week-plan.line', needs: ['records'] },
  nutrients: { title: 'section.nutrients', line: 'section.nutrients.line', needs: ['facts'] },
};
