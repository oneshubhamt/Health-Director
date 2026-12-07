/**
 * Commands: the one way anything is written (BUILD §1, rule 2). Each reads, decides and writes in one
 * transaction through the data layer's write path. Package 1.2 has the commands its own data needs:
 * the settings. The commands for records and facts arrive with their kinds.
 */

import { clampScale } from '../core/first-paint.ts';
import type { SettingKey, SettingValues } from '../domain/settings.ts';
import type { Command } from '../domain/store.ts';

/** Sets a setting to `value`, deciding from the setting as it is stored now; nothing is written if it is already that. */
export function setSetting<K extends SettingKey>(key: K, value: SettingValues[K]): Command<void> {
  return {
    name: `set ${key}`,
    run: async (tx) => {
      const seen = await tx.setting(key);
      await tx.setSetting(key, value, seen);
    },
  };
}

/** Sets the text and touch size, kept within the rules' bounds (`RULES.textScaleMin`–`textScaleMax`). */
export function setScale(scale: number): Command<void> {
  return setSetting('scale', clampScale(scale));
}
