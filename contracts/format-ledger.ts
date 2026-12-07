/**
 * Format ledger: the one supported set of stored formats.
 *
 * This file is the authority (BUILD §2; DATA §1–2). The code that reads and writes a format takes
 * its number from here, so the two cannot drift. Data in a format newer than `current` is held,
 * not changed: it is kept out of reads and refused for writes (DATA §2, data rule 4).
 *
 * Three things are separate and never stand in for each other (Revision Director's lesson):
 * an IndexedDB layout version, a kind's format number, and the release string.
 */

export interface FormatEntry {
  /** The format this version writes. */
  readonly current: number;
  /** Every format this version can read. Older formats are listed only while a reader exists. */
  readonly readable: readonly number[];
}

export interface FormatLedger {
  /** IndexedDB layout versions, per database. Package 1.2 adds them with the databases. */
  readonly layouts: Readonly<Record<string, FormatEntry>>;
  /** Format numbers per kind of record and fact. Package 1.2 adds them with the table of kinds. */
  readonly kinds: Readonly<Record<string, FormatEntry>>;
  /** The localStorage startup mirror read by the early boot script. */
  readonly startupMirror: FormatEntry;
}

export const FORMAT_LEDGER = {
  layouts: {},
  kinds: {},
  startupMirror: { current: 1, readable: [1] },
} as const satisfies FormatLedger;
