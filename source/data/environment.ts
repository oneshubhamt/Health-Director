/**
 * The browser's storage, clock and chance, as the data layer uses them. Everything storage-related the
 * data layer touches comes through this object, so tests run the real data layer over an in-memory
 * IndexedDB (`fake-indexeddb`), a stand-in localStorage and a pinned clock (BUILD §3: run the real
 * thing, fake only the edges). The app's own code never sees it: only the composition root makes one.
 */

import type { DeviceSelfDescription } from '../domain/device-id.ts';

/** The part of `localStorage` the app uses. Either call may throw (storage blocked, quota full). */
export interface LocalStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The part of `IDBKeyRange` the data layer uses. */
export interface KeyRanges {
  bound(lower: unknown, upper: unknown): IDBKeyRange;
}

/** The part of `navigator.storage` the data layer uses. */
export interface PersistenceManager {
  persisted(): Promise<boolean>;
  persist(): Promise<boolean>;
}

/** Timers, so a test can stand in for them. */
export interface Timers {
  setTimeout(callback: () => void, milliseconds: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface StorageEnvironment {
  readonly indexedDB: IDBFactory;
  readonly keyRanges: KeyRanges;
  /** `navigator.locks`, or `null` where the browser has none (writes are then serialised by IndexedDB alone). */
  readonly locks: LockManager | null;
  /** Opens a `BroadcastChannel`, or `null` where the browser has none. */
  readonly openChannel: ((name: string) => BroadcastChannel) | null;
  /** `localStorage`, or `null` where it cannot be reached at all. */
  readonly localStorage: LocalStore | null;
  readonly persistence: PersistenceManager | null;
  /** The moment now. */
  readonly now: () => Temporal.Instant;
  /** A fresh entry id (`crypto.randomUUID()`). */
  readonly randomUUID: () => string;
  /** `bytes` random bytes as lowercase hex. */
  readonly randomHex: (bytes: number) => string;
  /** What the browser says about itself, for the device id. */
  readonly self: DeviceSelfDescription;
  readonly timers: Timers;
}

function hex(bytes: number): string {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return [...values].map((value) => value.toString(16).padStart(2, '0')).join('');
}

/** `localStorage` itself can throw when it is reached (storage blocked), so it is reached on each call. */
const BROWSER_LOCAL_STORE: LocalStore = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => {
    localStorage.setItem(key, value);
  },
};

/** `navigator.userAgentData.platform` where the browser has it (Chromium), else `navigator.platform`. */
function platformOf(navigatorLike: Navigator): string {
  const data: unknown = Reflect.get(navigatorLike, 'userAgentData');
  if (typeof data === 'object' && data !== null) {
    const platform: unknown = Reflect.get(data, 'platform');
    if (typeof platform === 'string') return platform;
  }
  return navigatorLike.platform;
}

/** The real browser's storage, clock and chance. Called once, by the composition root. */
export function browserEnvironment(): StorageEnvironment {
  return {
    indexedDB,
    keyRanges: IDBKeyRange,
    locks: Reflect.has(navigator, 'locks') ? navigator.locks : null,
    openChannel: typeof BroadcastChannel === 'function' ? (name) => new BroadcastChannel(name) : null,
    localStorage: BROWSER_LOCAL_STORE,
    persistence: Reflect.has(navigator, 'storage') ? navigator.storage : null,
    now: () => Temporal.Now.instant(),
    randomUUID: () => crypto.randomUUID(),
    randomHex: hex,
    self: {
      userAgent: navigator.userAgent,
      platform: platformOf(navigator),
      maxTouchPoints: navigator.maxTouchPoints,
    },
    timers: {
      setTimeout: (callback, milliseconds) => globalThis.setTimeout(callback, milliseconds),
      clearTimeout: (handle) => {
        if (typeof handle === 'number') globalThis.clearTimeout(handle);
      },
    },
  };
}
