import type { Transaction } from "dexie";

/** A timestamp gives stable file ordering; `version` is the monotonic Dexie schema version. */
export interface MigrationDefinition {
  readonly timestamp: string;
  readonly version: number;
  /** Only tables added, altered, or explicitly removed in this version. */
  readonly schemaChanges?: Readonly<Record<string, string | null>>;
  /** Data migration executed atomically by Dexie during an upgrade. */
  upgrade?(transaction: Transaction): PromiseLike<unknown> | void;
}
