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
  device: { name: 'swasthos', perProfile: false, stores: ['profiles', 'device'] },
  /** One per person: `swasthos~<profile scope>`. */
  person: {
    name: 'swasthos~',
    perProfile: true,
    stores: ['records', 'facts', 'settings', 'meta'],
  },
} as const satisfies Readonly<Record<string, DatabaseIdentity>>;

export const LOCAL_STORAGE_KEYS = {
  /** Theme, language, scale, presentation and active profile, for a first paint with no flash. */
  startupMirror: 'swasthos.startup-mirror',
  /** Choices that belong to this device only: hints seen, permissions asked. */
  deviceOnly: 'swasthos.device-only',
  /** When data was last saved here: the engine's recovery marker (DATA §2). */
  storageHealth: 'swasthos.storage-health',
} as const satisfies Readonly<Record<string, string>>;

/**
 * The spelling of a profile id (PLAN §5: `prof_<name>_<time>_<random>`), Study Director's: the name
 * as 1–24 lowercase letters or digits, the time in base 36 (6–12 characters), and eight hex digits of
 * chance. A profile id is also the person's storage scope, part of their database name, so only this
 * exact, short, plain form is accepted anywhere: at most 51 characters, nothing a name could break on.
 * Package 1.2 makes ids that match it.
 */
export const PROFILE_ID_PATTERN = /^prof_[a-z0-9]{1,24}_[a-z0-9]{6,12}_[a-f0-9]{8}$/u;

export const CANONICAL_IDENTITIES = {
  databases: DATABASES,
  localStorage: LOCAL_STORAGE_KEYS,
  profileId: PROFILE_ID_PATTERN,
} as const;
