import type Dexie from "dexie";
import { initialSchemaMigration } from "./20261217080000_initial_schema";
import { addCurrentSchemaMigration } from "./20261217090000_add_current_schema";
import type { MigrationDefinition } from "./MigrationDefinition";

export const databaseMigrations: MigrationDefinition[] = [
  initialSchemaMigration,
  addCurrentSchemaMigration,
];

export function registerDatabaseMigrations(database: Dexie): void {
  const ordered = [...databaseMigrations].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );
  const timestamps = new Set<string>();
  ordered.forEach((migration, index) => {
    const expectedVersion = index + 1;
    if (migration.version !== expectedVersion) {
      throw new Error(
        `Migration ${migration.timestamp} tem versão ${migration.version}; esperado ${expectedVersion}.`,
      );
    }
    if (!/^\d{14}$/.test(migration.timestamp))
      throw new Error(
        `Timestamp de migration inválido: ${migration.timestamp}.`,
      );
    if (timestamps.has(migration.timestamp))
      throw new Error(
        `Timestamp de migration duplicado: ${migration.timestamp}.`,
      );
    timestamps.add(migration.timestamp);
  });
  for (const migration of ordered) {
    const version = database.version(migration.version);
    if (migration.schemaChanges) version.stores({ ...migration.schemaChanges });
    if (migration.upgrade) version.upgrade(migration.upgrade);
  }
}
