import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createRecipesTableV1: TableSchemaMigration = {
  tableName: "recipes",
  schema: "id, name, favorite, archivedAt, updatedAt",
};
