/** One explicit schema action for one IndexedDB table. */
export interface TableSchemaMigration {
  readonly tableName: string;
  /** Dexie index definition, or null to delete the table. */
  readonly schema: string | null;
}
