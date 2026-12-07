/**
 * The presets are data (PLAN §5, rule 8), and these are the laws that data keeps: each preset is offered
 * once under its own id; it names only registered places and sections, each once; settings and Today
 * are always reached; and Simple shows only `simple.` words, held to the word limit.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RULES } from '../../core/rules.ts';
import { PRESENTATION_IDS } from '../../domain/choices.ts';
import { CHEER_LEVELS, PLACE_IDS, SECTION_IDS } from '../../domain/presentation.ts';
import { SIMPLE_PREFIX } from '../kit/words/words.ts';
import { SECTIONS } from '../places/sections.ts';
import { PRESET_ORDER, PRESETS } from './presets.ts';

const presets = Object.entries(PRESETS);

describe('the presets', () => {
  it('are each under their own id, and offered once each', () => {
    for (const [key, preset] of presets) assert.equal(preset.id, key);
    assert.deepEqual([...PRESET_ORDER].sort(), [...PRESENTATION_IDS].sort());
  });

  it('name only registered places and sections, each once, and Today shows something', () => {
    for (const [id, preset] of presets) {
      assert.equal(new Set(preset.places).size, preset.places.length, `${id}: places once each`);
      for (const place of preset.places) assert.ok(PLACE_IDS.includes(place), `${id}: ${place}`);
      assert.ok(preset.today.length > 0, `${id}: Today shows something`);
      assert.equal(new Set(preset.today).size, preset.today.length, `${id}: sections once each`);
      for (const section of preset.today) assert.ok(SECTION_IDS.includes(section), `${id}: ${section}`);
      for (const place of Object.keys(preset.labels)) assert.ok(preset.places.some((own) => own === place), `${id} renames only its own places`);
    }
  });

  it('open on Today, and reach settings: through More, or the For family door where there is no tab bar', () => {
    for (const [id, preset] of presets) {
      if (preset.places.length === 0) continue;
      assert.equal(preset.places[0], 'today', `${id} opens on Today`);
      assert.ok(preset.places.includes('more'), `${id} reaches settings through More`);
    }
  });

  it("keep their text size within the rules' bounds, and Simple's is the largest", () => {
    for (const [id, preset] of presets) assert.ok(preset.scale >= RULES.textScaleMin && preset.scale <= RULES.textScaleMax, id);
    assert.equal(Math.max(...presets.map(([, preset]) => preset.scale)), PRESETS.simple.scale);
  });

  it('keep Cheer Lively for everyone by default (DECISIONS, 1 Dec 2026)', () => {
    for (const [id, preset] of presets) {
      assert.ok(CHEER_LEVELS.includes(preset.cheer));
      assert.equal(preset.cheer, 'lively', id);
    }
  });

  it('show only Simple words where they show no numbers: the heading, every section and its line', () => {
    const plain = presets.filter(([, preset]) => preset.numbers === 'none');
    assert.deepEqual(plain.map(([id]) => id), ['simple']);
    for (const [id, preset] of plain) {
      assert.ok(preset.todayHeading?.startsWith(SIMPLE_PREFIX) === true, `${id}: Today's heading`);
      assert.deepEqual(preset.places, [], `${id}: no tab bar, so no place names`);
      for (const section of preset.today) {
        assert.ok(SECTIONS[section].title.startsWith(SIMPLE_PREFIX), `${id}: ${section}'s title`);
        assert.ok(SECTIONS[section].line.startsWith(SIMPLE_PREFIX), `${id}: ${section}'s line`);
      }
    }
  });

  it('match PLAN §5–8: Gym as today, Everything with Food, Simple without a tab bar', () => {
    assert.deepEqual(PRESETS.gym.places, ['today', 'training', 'body', 'more']);
    assert.equal(PRESETS.gym.labels.training, 'place.lifts');
    assert.deepEqual(PRESETS.everything.places, ['today', 'food', 'training', 'body', 'more']);
    assert.deepEqual(PRESETS.simple.places, []);
    assert.equal(PRESETS.simple.scale, RULES.simpleScale);
  });
});
