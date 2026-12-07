/**
 * First run (PLAN §5): two big buttons, हिंदी and English; then "Who is this for?", with the presentations
 * as picture cards. Nothing else is asked before first use (PLAN §4): the profile is made with the chosen
 * language and presentation, the presentation's text size, the device's theme and time zone, and a name
 * the person can change later.
 *
 * Every control is a button, so it works by touch, mouse and keyboard alike; each step's heading takes
 * focus when the step opens. Nothing is stored until a presentation is chosen.
 */

import type { FirstPaint } from '../core/first-paint.ts';
import type { Language } from '../domain/choices.ts';
import { button, el, focusHeading, heading } from './kit/dom.ts';
import { applyFirstPaint } from './kit/first-paint.ts';
import { icon } from './kit/icons.ts';
import { wordsFor, type TextKey } from './kit/words/words.ts';
import type { Preset } from './presentations/preset.ts';
import { PRESET_ORDER, PRESETS } from './presentations/presets.ts';

export interface FirstRunParts {
  readonly page: HTMLElement;
  readonly container: HTMLElement;
  readonly firstPaint: FirstPaint;
  /** Makes the profile; the app then starts as it does on any later start. */
  readonly create: (lang: Language, preset: Preset, name: string) => Promise<void>;
}

/** Hindi first: each language named in its own script, the same in both lists. */
const LANGUAGE_BUTTONS: readonly (readonly [Language, TextKey])[] = [
  ['hi', 'language.hi'],
  ['en', 'language.en'],
];

export function showFirstRun(parts: FirstRunParts): void {
  const main = el('main', { id: 'screen', 'data-screen': 'first-run-language' });
  parts.container.classList.remove('with-tabs');
  parts.container.replaceChildren(main);

  const chooseLanguage = (): void => {
    main.dataset['screen'] = 'first-run-language';
    main.replaceChildren(
      heading(wordsFor(parts.firstPaint.lang)['app.name']),
      el(
        'div',
        { class: 'big-choices' },
        LANGUAGE_BUTTONS.map(([lang, name]) =>
          button({ class: 'big', lang, id: `first-run-${lang}` }, [wordsFor(lang)[name]], () => {
            chooseWho(lang);
          }),
        ),
      ),
    );
  };

  const chooseWho = (lang: Language): void => {
    const words = wordsFor(lang);
    applyFirstPaint(parts.page, { ...parts.firstPaint, lang, presentation: null, profileScope: null });
    document.title = words['app.name'];
    const status = el('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
    const cards = PRESET_ORDER.map((id) => {
      const preset = PRESETS[id];
      return button({ class: 'card', id: `first-run-${id}`, 'data-presentation': id }, [
        icon(preset.icon),
        el('strong', {}, [words[preset.name]]),
        el('span', { class: 'muted' }, [words[preset.line]]),
      ], () => {
        for (const control of main.querySelectorAll('button')) control.disabled = true;
        status.textContent = words['firstRun.saving'];
        parts.create(lang, preset, words['profile.defaultName']).catch(() => {
          for (const control of main.querySelectorAll('button')) control.disabled = false;
          status.textContent = words['firstRun.failed'];
        });
      });
    });
    main.dataset['screen'] = 'first-run-who';
    main.replaceChildren(
      button({ class: 'back', id: 'first-run-back' }, [words['firstRun.back']], () => {
        applyFirstPaint(parts.page, parts.firstPaint);
        chooseLanguage();
        focusHeading(main);
      }),
      heading(words['firstRun.who']),
      el('div', { class: 'cards' }, cards),
      status,
    );
    focusHeading(main);
  };

  chooseLanguage();
}
