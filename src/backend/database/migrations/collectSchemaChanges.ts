import type { TableSchemaMigration } from "./TableSchemaMigration";

/** Combines table-scoped schema actions and rejects duplicate edits in one version. */
export function collectSchemaChanges(
  migrations: readonly TableSchemaMigration[],
): Record<string, string | null> {
  const changes: Record<string, string | null> = {};
  for (const migration of migrations) {
    if (Object.prototype.hasOwnProperty.call(changes, migration.tableName)) {
      throw new Error(
        `A tabela ${migration.tableName} foi declarada mais de uma vez nesta versão.`,
      );
    }
    changes[migration.tableName] = migration.schema;
  }
  return changes;
}
