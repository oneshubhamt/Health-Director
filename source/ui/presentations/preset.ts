/**
 * A preset: a presentation as data (PLAN §5, rule 8), with the words first run and settings show for it.
 * Screens and Today sections are registered once (`ui/places/`); a preset names them by id, so changing
 * what one person sees changes data, not code.
 */

import type { PlaceId, Presentation } from '../../domain/presentation.ts';
import type { IconName } from '../kit/icons.ts';
import type { TextKey } from '../kit/words/words.ts';

export interface Preset extends Presentation {
  /** Its name, as first run and settings offer it. */
  readonly name: TextKey;
  /** One line saying who it suits. */
  readonly line: TextKey;
  /** The picture on its card. */
  readonly icon: IconName;
  /** Places this preset calls by another name (Gym's Training is "Lifts", as in today's app). */
  readonly labels: Readonly<Partial<Record<PlaceId, TextKey>>>;
  /** The heading of Today, where it is not the place's own name. */
  readonly todayHeading?: TextKey;
}
