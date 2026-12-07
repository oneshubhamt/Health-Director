/**
 * The storage part of the start-up capability check (BUILD §2): whether this browser has IndexedDB at
 * all. A browser that has it but will not let this site use it (a private window, a blocked site) is
 * found when the database is opened, and start-up says so (`unavailable`).
 */

export function storageFeatures(): { readonly indexedDB: boolean } {
  // Read off the global object: in a browser without it, the bare name would throw.
  const factory: unknown = Reflect.get(globalThis, 'indexedDB');
  return { indexedDB: typeof factory === 'object' && factory !== null };
}
