/**
 * Canonical identities: the names of every database, store and storage key the app uses.
 *
 * This file is the authority (BUILD §2). The design is in DATA §2. A name here never changes
 * once real data has been written under it; renaming means a format change. Package 1.2 builds
 * the code that opens the databases; the early boot script already reads the startup mirror.
 * The groups are separate exports so that code bundles only the names it uses.
 */

export interface DatabaseIdentity {
  /** The IndexedDB database name, or the prefix a profile scope is appended to. */
  readonly name: string;
  readonly perProfile: boolean;
  readonly stores: readonly string[];
}

export const DATABASES = {
  /** One per device: the profile list, the active profile, the device id. */
  device: { name: 'health-director', perProfile: false, stores: ['profiles', 'device'] },
  /** One per person: `health-director~<profile scope>`. */
  person: {
    name: 'health-director~',
    perProfile: true,
    stores: ['records', 'facts', 'settings', 'meta'],
  },
} as const satisfies Readonly<Record<string, DatabaseIdentity>>;

export const LOCAL_STORAGE_KEYS = {
  /** Theme, language, scale, presentation and active profile, for a first paint with no flash. */
  startupMirror: 'health-director.startup-mirror',
  /** Choices that belong to this device only: hints seen, permissions asked. */
  deviceOnly: 'health-director.device-only',
  /** When data was last saved here: the engine's recovery marker (DATA §2). */
  storageHealth: 'health-director.storage-health',
} as const satisfies Readonly<Record<string, string>>;

export const CANONICAL_IDENTITIES = {
  databases: DATABASES,
  localStorage: LOCAL_STORAGE_KEYS,
} as const;
