/**
 * What a screen is given, and what it gives back. A screen draws from its view and never writes: it
 * asks the shell to run a command (rule 2), and the shell shows the result, the undo line and any
 * failure. Every screen is registered once (`registry.ts`) and loaded only when first opened.
 */

import type { Command } from '../../domain/store.ts';
import type { Language } from '../../domain/choices.ts';
import type { ProfileEntry } from '../../domain/profile.ts';
import type { SettingValues } from '../../domain/settings.ts';
import type { ScreenId } from '../kit/routes.ts';
import type { TextKey, WordList } from '../kit/words/words.ts';
import type { Preset } from '../presentations/preset.ts';

/** A setting change shown at once, before the command that saves it has finished ("instant, then true"). */
export type Preview = Partial<SettingValues>;

export interface ScreenView {
  readonly words: WordList;
  readonly lang: Language;
  readonly preset: Preset;
  readonly settings: SettingValues;
  readonly profile: ProfileEntry;
  /** Whether the person's data may be changed here: a newer version's database is only read. */
  readonly canWrite: boolean;
  /** The address of a screen, for links. */
  readonly href: (screen: ScreenId) => string;
  /** Runs a command; `label` names it on the undo line. */
  readonly act: (label: TextKey, command: Command<void>, preview?: Preview) => Promise<void>;
}

export interface Screen {
  /** Draws the screen into `target`, which is empty. Its first element is its `h1`. */
  render(target: HTMLElement, view: ScreenView): void;
}

/** The stores whose change makes a screen draw itself again (DATA §2): it declares the data it needs. */
export type StoreNeed = 'settings' | 'records' | 'facts';
