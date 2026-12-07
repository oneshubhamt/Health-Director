/**
 * Routes (PLAN §5): an address names a screen; what the presentation does not reach goes home, with the
 * address replaced; settings is reached from every presentation.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRESETS } from '../presentations/presets.ts';
import { SCREEN_IDS, backFromSettings, hashOf, homeOf, reachable, resolve, screenOf, tabFor } from './routes.ts';

describe('routes', () => {
  it('reads back every address it writes (a round trip)', () => {
    for (const screen of SCREEN_IDS) assert.equal(screenOf(hashOf(screen)), screen);
  });

  it('names no screen for anything else', () => {
    for (const hash of ['', '#', '#/', '#today', '#/Today', '#/today/', '#/nowhere', '/today', '#/settings?x']) assert.equal(screenOf(hash), null, hash);
  });

  it('starts every presentation on Today', () => {
    for (const preset of Object.values(PRESETS)) assert.equal(homeOf(preset), 'today', preset.id);
  });

  it('reaches settings, and Today, from every presentation', () => {
    for (const preset of Object.values(PRESETS)) {
      assert.ok(reachable(preset).includes('settings'), preset.id);
      assert.ok(reachable(preset).includes('today'), preset.id);
    }
  });

  it('shows a reached screen as named, and sends anything else home to be replaced', () => {
    const gym = PRESETS.gym;
    assert.deepEqual(resolve('#/training', gym), { screen: 'training', replace: false });
    assert.deepEqual(resolve('#/settings', gym), { screen: 'settings', replace: false });
    assert.deepEqual(resolve('#/food', gym), { screen: 'today', replace: true });
    assert.deepEqual(resolve('', gym), { screen: 'today', replace: true });
    assert.deepEqual(resolve('#/training', PRESETS.simple), { screen: 'today', replace: true });
  });

  it("marks settings under More where the tab bar has it, and Back leads there; else home", () => {
    assert.equal(tabFor('settings', PRESETS.everything), 'more');
    assert.equal(backFromSettings(PRESETS.everything), 'more');
    assert.equal(tabFor('settings', PRESETS.simple), null);
    assert.equal(backFromSettings(PRESETS.simple), 'today');
    assert.equal(tabFor('food', PRESETS.gym), null);
  });
});
