/**
 * Settings basics (PLAN §5): language, light or dark, text size, and who the app is for. Reached from
 * More, or in Simple through the For family door. Each change is a command, shown at once and saved
 * behind it, with Undo at the foot of the screen; moving to another presentation also gives its text size.
 */

import { stepScale } from '../../core/first-paint.ts';
import { choosePresentation, setScale, setSetting } from '../../app/commands.ts';
import { THEMES, type Language, type Theme } from '../../domain/choices.ts';
import { choiceGroup } from '../kit/choice.ts';
import { button, el, heading } from '../kit/dom.ts';
import { icon } from '../kit/icons.ts';
import { backFromSettings } from '../kit/routes.ts';
import type { TextKey } from '../kit/words/words.ts';
import { PRESET_ORDER, PRESETS } from '../presentations/presets.ts';
import type { Screen, ScreenView } from './screen.ts';

const LANGUAGE_NAMES: { readonly [K in Language]: TextKey } = { hi: 'language.hi', en: 'language.en' };
/** Hindi first, as first run offers them (PLAN §5). */
const LANGUAGE_ORDER = ['hi', 'en'] as const satisfies readonly Language[];
const THEME_NAMES: { readonly [K in Theme]: TextKey } = { auto: 'theme.auto', light: 'theme.light', dark: 'theme.dark' };

function percent(scale: number, lang: Language): string {
  return new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { style: 'percent', maximumFractionDigits: 0 }).format(scale);
}

function textSize(view: ScreenView): HTMLFieldSetElement {
  const { words, settings } = view;
  const smaller = stepScale(settings.scale, -1);
  const larger = stepScale(settings.scale, 1);
  const change = (scale: number): void => {
    void view.act('undo.scale', setScale(scale), { scale });
  };
  return el('fieldset', { class: 'choices', 'data-choice': 'scale' }, [
    el('legend', {}, [words['settings.size']]),
    el('p', { id: 'scale-now', 'aria-live': 'polite' }, [words['settings.sizeNow'](percent(settings.scale, view.lang))]),
    el('div', { class: 'row' }, [
      button({ id: 'scale-smaller', disabled: !view.canWrite || smaller === settings.scale, 'aria-describedby': 'scale-now' }, [words['settings.smaller']], () => {
        change(smaller);
      }),
      button({ id: 'scale-larger', disabled: !view.canWrite || larger === settings.scale, 'aria-describedby': 'scale-now' }, [words['settings.larger']], () => {
        change(larger);
      }),
    ]),
  ]);
}

export const settings: Screen = {
  render(target, view) {
    const { words, settings: now, canWrite } = view;
    target.append(
      el('a', { class: 'back', href: view.href(backFromSettings(view.preset)), id: 'settings-back' }, [words['settings.back']]),
      heading(words['settings.title']),
    );
    if (!canWrite) target.append(el('p', { class: 'note' }, [words['settings.readOnly']]));
    target.append(
      choiceGroup({
        name: 'lang',
        legend: words['settings.language'],
        options: LANGUAGE_ORDER.map((lang) => ({ value: lang, label: [words[LANGUAGE_NAMES[lang]]], lang })),
        chosen: now.lang,
        disabled: !canWrite,
        onChoose: (lang) => {
          void view.act('undo.lang', setSetting('lang', lang), { lang });
        },
      }),
      choiceGroup({
        name: 'theme',
        legend: words['settings.theme'],
        options: THEMES.map((theme) => ({ value: theme, label: [words[THEME_NAMES[theme]]] })),
        chosen: now.theme,
        disabled: !canWrite,
        onChoose: (theme) => {
          void view.act('undo.theme', setSetting('theme', theme), { theme });
        },
      }),
      textSize(view),
      choiceGroup({
        name: 'presentation',
        legend: words['settings.who'],
        variant: 'cards',
        options: PRESET_ORDER.map((id) => {
          const preset = PRESETS[id];
          return {
            value: id,
            label: [icon(preset.icon), el('strong', {}, [words[preset.name]]), el('span', { class: 'muted' }, [words[preset.line]])],
          };
        }),
        chosen: now.presentation,
        disabled: !canWrite,
        onChoose: (id) => {
          const scale = PRESETS[id].scale;
          void view.act('undo.presentation', choosePresentation(id, scale), { presentation: id, scale });
        },
      }),
      el('p', { class: 'muted' }, [words['settings.who.line']]),
    );
  },
};
