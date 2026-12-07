/**
 * A set of choices of which one holds: a group of radio buttons, so it is named by its legend, moved
 * through with the arrow keys and read by screen readers as one choice, and each option is a large
 * touch target.
 */

import { el, type Child } from './dom.ts';

export interface Option<T extends string> {
  readonly value: T;
  /** The option's own words, or a picture card's parts. */
  readonly label: readonly Child[];
  /** Set where the option is in another language than the page (a language's own name). */
  readonly lang?: string;
}

export interface ChoiceGroup<T extends string> {
  /** The group's name in the form, and the start of each option's id. */
  readonly name: string;
  readonly legend: string;
  readonly options: readonly Option<T>[];
  readonly chosen: T;
  readonly disabled: boolean;
  readonly onChoose: (value: T) => void;
  /** A class for the group, for picture cards. */
  readonly variant?: 'cards';
}

export function choiceGroup<T extends string>(group: ChoiceGroup<T>): HTMLFieldSetElement {
  const options = group.options.map((option) => {
    const input = el('input', {
      type: 'radio',
      name: group.name,
      id: `${group.name}-${option.value}`,
      value: option.value,
      checked: option.value === group.chosen,
      disabled: group.disabled,
    });
    input.addEventListener('change', () => {
      if (input.checked) group.onChoose(option.value);
    });
    return el('label', { class: 'option', for: input.id, lang: option.lang }, [input, el('span', { class: 'option-text' }, [...option.label])]);
  });
  return el('fieldset', { class: group.variant === 'cards' ? 'choices cards' : 'choices', 'data-choice': group.name }, [
    el('legend', {}, [group.legend]),
    ...options,
  ]);
}
