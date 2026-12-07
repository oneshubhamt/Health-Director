/**
 * Copy diagnostics (BUILD §2; Study Director, Practice Director): plain text for whoever is helping,
 * copied by one button in More (package 1.6). It holds the app's release, the storage's health, whether
 * the browser keeps the data, the change counter, counts per kind and the last errors, and never any
 * content: no names, foods, notes or profile ids (a profile id carries part of a name).
 */

import { PRODUCTION_LIMITS } from '../../contracts/production-limits.ts';
import type { Census, MirrorRepair, PersistenceState } from '../domain/store.ts';
import { StorageRefused } from '../domain/store.ts';
import type { MirrorStatus } from '../domain/startup-mirror.ts';
import { instantText, type IsoInstant } from '../domain/time.ts';

/** One error, as diagnostics keeps it: where and what kind of error, never its message. */
export interface ErrorNote {
  readonly at: IsoInstant;
  /** The command or step that failed. */
  readonly where: string;
  readonly name: string;
  /** For a refusal by the data layer, its reason. */
  readonly reason: string | null;
}

/** The last errors, kept in memory only (`PRODUCTION_LIMITS.diagnosticsErrors`). */
export class ErrorLog {
  private readonly notes: ErrorNote[] = [];

  record(where: string, error: unknown, at: Temporal.Instant): void {
    this.notes.push({
      at: instantText(at),
      where,
      name: error instanceof Error ? error.name : typeof error,
      reason: error instanceof StorageRefused ? error.reason : null,
    });
    if (this.notes.length > PRODUCTION_LIMITS.diagnosticsErrors) this.notes.splice(0, this.notes.length - PRODUCTION_LIMITS.diagnosticsErrors);
  }

  list(): readonly ErrorNote[] {
    return [...this.notes];
  }
}

export interface DiagnosticsInput {
  /** The release string, the app's provenance (package 1.7 gives it; until then, the build's). */
  readonly release: string;
  readonly at: Temporal.Instant;
  /** What start-up found (`ready`, `first-run`, `cleared` …). */
  readonly start: string;
  readonly mirror: MirrorStatus;
  readonly mirrorRepair: MirrorRepair | null;
  /** The device's type and browser, as its id says (`iphone`, `safari`), never the id itself. */
  readonly device: { readonly type: string; readonly browser: string } | null;
  readonly access: 'read-write' | 'read-only' | null;
  readonly persistence: PersistenceState;
  readonly counter: number | null;
  readonly census: Census | null;
  readonly errors: readonly ErrorNote[];
}

/** The text that Copy diagnostics puts on the clipboard. */
export function diagnosticsText(input: DiagnosticsInput): string {
  const lines = [
    'SwasthOS diagnostics',
    `Release: ${input.release}`,
    `Written: ${instantText(input.at)}`,
    `Device: ${input.device === null ? 'unknown' : `${input.device.type} · ${input.device.browser}`}`,
    `Start: ${input.start}`,
    `Startup mirror: ${input.mirror}${input.mirrorRepair === null ? '' : `, ${input.mirrorRepair}`}`,
    `Database: ${input.access ?? 'not open'}`,
    `Persistent storage: ${input.persistence}`,
    `Change counter: ${input.counter === null ? 'unknown' : String(input.counter)}`,
  ];
  if (input.census !== null) {
    const kinds = Object.keys(input.census.counts).sort();
    lines.push(`Counts: ${kinds.length === 0 ? 'none' : kinds.map((kind) => `${kind} ${String(input.census?.counts[kind] ?? 0)}`).join(', ')}`);
    lines.push(`Held (newer or unreadable): ${String(input.census.held.length)}`);
    for (const held of input.census.held) {
      lines.push(`  ${held.kind ?? 'unknown kind'} · format ${held.v === null ? '?' : String(held.v)} · ${held.why}${held.problem === null ? '' : ` · ${held.problem.path} ${held.problem.says}`}`);
    }
  }
  lines.push(`Errors (last ${String(PRODUCTION_LIMITS.diagnosticsErrors)}): ${String(input.errors.length)}`);
  for (const error of input.errors) {
    lines.push(`  ${error.at} · ${error.where} · ${error.name}${error.reason === null ? '' : ` · ${error.reason}`}`);
  }
  return `${lines.join('\n')}\n`;
}
