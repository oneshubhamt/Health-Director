/**
 * The service worker (BUILD §2), checked against the WebWorker libraries by its own compiler project.
 *
 * Package 1.7 gives it its work: the app shell first, then each screen's files and the library as
 * they are first used; never a data authority; an update waits for pending writes. Until then the
 * build does not emit it and the app does not register it.
 */

declare const self: ServiceWorkerGlobalScope;

/** The scope this worker controls, typed as a service worker rather than a plain worker. */
export const workerScope: ServiceWorkerGlobalScope = self;
