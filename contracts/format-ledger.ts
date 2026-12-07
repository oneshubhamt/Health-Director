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
  /** IndexedDB layout versions, per database: its stores and indexes (`STORE_LAYOUTS`). */
  readonly layouts: Readonly<Record<string, FormatEntry>>;
  /** Format numbers per kind of record, fact, setting and profile (DATA §1, the table of kinds). */
  readonly kinds: Readonly<Record<string, FormatEntry>>;
  /** Format numbers of the operational markers in the device and meta stores. */
  readonly markers: Readonly<Record<string, FormatEntry>>;
  /** The localStorage startup mirror read by the early boot script. */
  readonly startupMirror: FormatEntry;
  /** The localStorage storage-health marker: the recovery marker (DATA §2). */
  readonly storageHealth: FormatEntry;
  /** The localStorage choices that belong to this device only. */
  readonly deviceOnly: FormatEntry;
  /** The message other tabs receive over `BroadcastChannel` when something changed. */
  readonly changeNotice: FormatEntry;
}

/** The startup mirror's format, a constant of its own so the early boot script carries only this one. */
export const STARTUP_MIRROR_FORMAT_ENTRY = { current: 1, readable: [1] } as const satisfies FormatEntry;

export const FORMAT_LEDGER = {
  layouts: {
    device: { current: 1, readable: [1] },
    person: { current: 1, readable: [1] },
  },
  kinds: {
    profile: { current: 1, readable: [1] },
    setting: { current: 1, readable: [1] },
  },
  markers: {
    device: { current: 1, readable: [1] },
    active: { current: 1, readable: [1] },
    library: { current: 1, readable: [1] },
    counter: { current: 1, readable: [1] },
  },
  startupMirror: STARTUP_MIRROR_FORMAT_ENTRY,
  storageHealth: { current: 1, readable: [1] },
  deviceOnly: { current: 1, readable: [1] },
  changeNotice: { current: 1, readable: [1] },
} as const satisfies FormatLedger;
