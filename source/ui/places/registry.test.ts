/**
 * Every screen and Today section is registered once (PLAN §5), with words from the word list and the
 * data it needs; a screen's file exists to be loaded.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SECTION_IDS } from '../../domain/presentation.ts';
import { ROOT } from '../../../tools/repo.ts';
import { SCREEN_IDS } from '../kit/routes.ts';
import { isWordKey } from '../kit/words/words.ts';
import { PRESETS } from '../presentations/presets.ts';
import { labelOf, needsOf, SCREENS } from './registry.ts';
import { SECTIONS } from './sections.ts';

describe('the registries', () => {
  it('register every screen, with its words and a file to load', () => {
    assert.deepEqual(Object.keys(SCREENS).sort(), [...SCREEN_IDS].sort());
    for (const screen of SCREEN_IDS) {
      assert.ok(isWordKey(SCREENS[screen].label), screen);
      assert.ok(fs.existsSync(path.join(ROOT, 'source/ui/places', `${screen}.ts`)), `${screen}.ts`);
    }
  });

  it('register every Today section, with its words', () => {
    assert.deepEqual(Object.keys(SECTIONS).sort(), [...SECTION_IDS].sort());
    for (const section of SECTION_IDS) {
      assert.ok(isWordKey(SECTIONS[section].title) && isWordKey(SECTIONS[section].line), section);
    }
  });

  it("gives Today the needs of the sections its presentation shows, and no others'", () => {
    for (const preset of Object.values(PRESETS)) {
      const needs = needsOf('today', preset.today);
      for (const section of preset.today) for (const need of SECTIONS[section].needs) assert.ok(needs.includes(need), `${preset.id}: ${need}`);
    }
    assert.deepEqual(needsOf('today', []), SCREENS.today.needs);
    assert.deepEqual(needsOf('settings', ['workout']), ['settings'], 'sections count only for Today');
  });

  it("calls a place by the preset's own name for it", () => {
    assert.equal(labelOf('training', PRESETS.gym), 'place.lifts');
    assert.equal(labelOf('training', PRESETS.everything), 'place.training');
    assert.equal(labelOf('settings', PRESETS.gym), 'settings.title');
  });
});
