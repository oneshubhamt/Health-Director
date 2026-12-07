/**
 * Telling the app's other tabs what changed, over one `BroadcastChannel` (DATA §2). A notice says only
 * where something changed; a tab that receives one reads the database again. Messages are checked on
 * arrival like stored data, and one this version cannot read is ignored.
 */

import { CHANNELS } from '../../contracts/canonical-identities.ts';
import { readChangeNotice, type ChangeNotice } from '../domain/change-notice.ts';
import type { StorageEnvironment } from './environment.ts';

export class Notices {
  private readonly channel: BroadcastChannel | null;
  private readonly listeners = new Set<(notice: ChangeNotice) => void>();

  constructor(environment: StorageEnvironment) {
    this.channel = environment.openChannel?.(CHANNELS.changes) ?? null;
    this.channel?.addEventListener('message', (event: MessageEvent<unknown>) => {
      const notice = readChangeNotice(event.data);
      if (notice === null) return;
      for (const listener of this.listeners) listener(notice);
    });
  }

  /** Tells the other tabs. A tab never receives its own notice. */
  post(notice: ChangeNotice): void {
    this.channel?.postMessage(notice);
  }

  /** Listens for other tabs' notices; returns a function that stops listening. */
  listen(listener: (notice: ChangeNotice) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  close(): void {
    this.listeners.clear();
    this.channel?.close();
  }
}
