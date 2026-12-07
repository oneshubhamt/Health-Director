/**
 * Small, careful helpers over IndexedDB: requests as promises, a transaction's end as a promise, and
 * opening a database with a time limit and one retry (Study Director's persistence), refusing any
 * upgrade this version does not know how to make.
 */

import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import { STORE_LAYOUTS } from '../../contracts/canonical-identities.ts';
import type { StorageEnvironment } from './environment.ts';

export type StoreName = keyof typeof STORE_LAYOUTS;

/** The result of one request. */
export function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => {
      resolve(request.result);
    });
    request.addEventListener('error', () => {
      reject(request.error ?? new DOMException('The request failed.', 'UnknownError'));
    });
  });
}

/** The value stored under `key`, or `undefined`; unchecked until a codec reads it. */
export function readOne(source: IDBObjectStore | IDBIndex, key: IDBValidKey): Promise<unknown> {
  return requestResult<unknown>(source.get(key));
}

/** Every value in a store or index, or under a key or range; unchecked until a codec reads them. */
export function readAll(source: IDBObjectStore | IDBIndex, query?: IDBValidKey | IDBKeyRange): Promise<readonly unknown[]> {
  return requestResult<unknown[]>(query === undefined ? source.getAll() : source.getAll(query));
}

/** Settles when the transaction commits, or rejects when it aborts. */
export function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => {
      resolve();
    });
    transaction.addEventListener('abort', () => {
      reject(transaction.error ?? new DOMException('The transaction was aborted.', 'AbortError'));
    });
  });
}

/** Aborts a transaction that may already have finished. */
export function abortQuietly(transaction: IDBTransaction): void {
  try {
    transaction.abort();
  } catch {
    // It had already committed or aborted.
  }
}

/** The name of an error, for diagnostics: never its message, which could quote data. */
export function errorName(error: unknown): string {
  return error instanceof Error || error instanceof DOMException ? error.name : typeof error;
}

/** Creates the stores, keys and indexes of `STORE_LAYOUTS`, in an upgrade transaction. */
export function createStores(database: IDBDatabase, stores: readonly StoreName[]): void {
  for (const name of stores) {
    const layout = STORE_LAYOUTS[name];
    const store = database.createObjectStore(name, { keyPath: layout.keyPath });
    const indexes: Readonly<Record<string, string | readonly string[]>> = layout.indexes;
    for (const [index, keyPath] of Object.entries(indexes)) {
      store.createIndex(index, typeof keyPath === 'string' ? keyPath : [...keyPath]);
    }
  }
}

function sameKeyPath(found: string | string[], expected: string | readonly string[]): boolean {
  if (typeof expected === 'string') return found === expected;
  return Array.isArray(found) && found.length === expected.length && expected.every((part, at) => found[at] === part);
}

/** Whether the database has every store and index `STORE_LAYOUTS` gives it, each keyed as it says. */
export function hasLayout(database: IDBDatabase, stores: readonly StoreName[]): boolean {
  if (!stores.every((name) => database.objectStoreNames.contains(name))) return false;
  const transaction = database.transaction([...stores], 'readonly');
  try {
    return stores.every((name) => {
      const layout = STORE_LAYOUTS[name];
      const store = transaction.objectStore(name);
      if (store.keyPath !== layout.keyPath) return false;
      const indexes: Readonly<Record<string, string | readonly string[]>> = layout.indexes;
      return Object.entries(indexes).every(
        ([index, keyPath]) => store.indexNames.contains(index) && sameKeyPath(store.index(index).keyPath, keyPath),
      );
    });
  } finally {
    abortQuietly(transaction);
  }
}

/**
 * What the upgrade callback decided: build the stores of a new database (`create`), or refuse, which
 * aborts the upgrade and leaves whatever was there exactly as it was.
 */
export type UpgradeDecision = 'create' | 'refuse';

export type OpenOutcome =
  | { readonly status: 'opened'; readonly database: IDBDatabase; readonly created: boolean }
  /** The upgrade was refused: `from` is the version the database had (0: it did not exist). */
  | { readonly status: 'refused'; readonly from: number }
  /** The database's version is newer than the one asked for. */
  | { readonly status: 'newer' }
  | { readonly status: 'blocked' }
  | { readonly status: 'timeout' }
  | { readonly status: 'error'; readonly why: string };

function openOnce(
  environment: StorageEnvironment,
  name: string,
  version: number | undefined,
  upgrade: (database: IDBDatabase, transaction: IDBTransaction, from: number) => UpgradeDecision,
): Promise<OpenOutcome> {
  return new Promise((resolve) => {
    let settled = false;
    let refusedFrom: number | null = null;
    let created = false;
    let failure: string | null = null;
    let timer: unknown = null;
    const finish = (outcome: OpenOutcome): void => {
      if (settled) {
        // A late success after a time-out or a block: close it, so it holds nothing open.
        if (outcome.status === 'opened') outcome.database.close();
        return;
      }
      settled = true;
      if (timer !== null) environment.timers.clearTimeout(timer);
      resolve(outcome);
    };

    let request: IDBOpenDBRequest;
    try {
      request = version === undefined ? environment.indexedDB.open(name) : environment.indexedDB.open(name, version);
    } catch (error) {
      finish({ status: 'error', why: errorName(error) });
      return;
    }
    timer = environment.timers.setTimeout(() => {
      finish({ status: 'timeout' });
    }, PRODUCTION_LIMITS.databaseOpenTimeoutMs);

    request.addEventListener('upgradeneeded', (event) => {
      const { transaction } = request;
      if (transaction === null) return;
      try {
        if (upgrade(request.result, transaction, event.oldVersion) === 'refuse') {
          refusedFrom = event.oldVersion;
          transaction.abort();
          return;
        }
        created = event.oldVersion === 0;
      } catch (error) {
        failure = errorName(error);
        abortQuietly(transaction);
      }
    });
    request.addEventListener('success', () => {
      const database = request.result;
      if (refusedFrom !== null || failure !== null) {
        database.close();
        finish(refusedFrom === null ? { status: 'error', why: failure ?? 'upgrade' } : { status: 'refused', from: refusedFrom });
        return;
      }
      finish({ status: 'opened', database, created });
    });
    request.addEventListener('error', (event) => {
      event.preventDefault();
      if (refusedFrom !== null) finish({ status: 'refused', from: refusedFrom });
      else if (failure !== null) finish({ status: 'error', why: failure });
      else if (request.error?.name === 'VersionError') finish({ status: 'newer' });
      else finish({ status: 'error', why: request.error?.name ?? 'UnknownError' });
    });
    request.addEventListener('blocked', () => {
      finish({ status: 'blocked' });
    });
  });
}

/**
 * Opens a database at `version` (or at whatever version it has, if `undefined`), trying once more if
 * the first attempt runs out of time. `upgrade` runs inside the upgrade transaction when one is needed.
 */
export async function openDatabase(
  environment: StorageEnvironment,
  name: string,
  version: number | undefined,
  upgrade: (database: IDBDatabase, transaction: IDBTransaction, from: number) => UpgradeDecision,
): Promise<OpenOutcome> {
  let outcome: OpenOutcome = { status: 'timeout' };
  for (let attempt = 0; attempt < PRODUCTION_LIMITS.databaseOpenAttempts; attempt += 1) {
    outcome = await openOnce(environment, name, version, upgrade);
    if (outcome.status !== 'timeout') return outcome;
  }
  return outcome;
}

/**
 * Runs `work` under the Web Lock `name`, so writes from two tabs never interleave (DATA §2). Where the
 * browser has no Web Locks, IndexedDB's own transactions still keep each write whole.
 */
export async function withLock<T>(environment: StorageEnvironment, name: string, work: () => Promise<T>): Promise<T> {
  if (environment.locks === null) return work();
  return environment.locks.request(name, { mode: 'exclusive' }, work);
}
