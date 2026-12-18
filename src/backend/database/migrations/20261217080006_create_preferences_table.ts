import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createPreferencesTableV1: TableSchemaMigration = {
  tableName: "preferences",
  schema: "key",
};
