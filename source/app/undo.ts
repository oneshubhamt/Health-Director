/**
 * Simple undo (DATA §1): the last command's changes are held in memory for a few seconds
 * (`RULES.undoSeconds`), with "Undo" at the foot of the screen. Undoing reverses them through the one
 * write path, which refuses if any entry changed since, so undo never overwrites newer work. After the
 * window, the record itself can be corrected. Nothing about undo is stored.
 */

import { RULES } from '../core/rules.ts';
import type { Change, Command } from '../domain/store.ts';

export interface UndoOffer {
  /** What would be undone, for the line at the foot of the screen. */
  readonly label: string;
  /** When the offer ends. */
  readonly until: Temporal.Instant;
}

interface Held {
  readonly label: string;
  readonly changes: readonly Change[];
  readonly until: Temporal.Instant;
}

export class UndoKeeper {
  private held: Held | null = null;
  private readonly window: Temporal.Duration;

  constructor(window: Temporal.Duration = Temporal.Duration.from({ seconds: RULES.undoSeconds })) {
    this.window = window;
  }

  /** Holds a command's changes; a command that changed nothing leaves the earlier offer as it was. */
  remember(label: string, changes: readonly Change[], at: Temporal.Instant): void {
    if (changes.length === 0) return;
    this.held = { label, changes, until: at.add(this.window) };
  }

  /** What can be undone at `now`, if anything. */
  offer(now: Temporal.Instant): UndoOffer | null {
    const held = this.current(now);
    return held === null ? null : { label: held.label, until: held.until };
  }

  /** Takes the changes to undo, if the offer still stands; the offer ends either way. */
  take(now: Temporal.Instant): readonly Change[] | null {
    const held = this.current(now);
    this.held = null;
    return held?.changes ?? null;
  }

  forget(): void {
    this.held = null;
  }

  private current(now: Temporal.Instant): Held | null {
    if (this.held !== null && Temporal.Instant.compare(now, this.held.until) >= 0) this.held = null;
    return this.held;
  }
}

/** The command that reverses `changes`, newest first. */
export function revertCommand(changes: readonly Change[]): Command<void> {
  return {
    name: 'undo',
    run: async (tx) => {
      await tx.revert(changes);
    },
  };
}
