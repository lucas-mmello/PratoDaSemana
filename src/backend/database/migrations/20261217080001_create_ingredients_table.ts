import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createIngredientsTableV1: TableSchemaMigration = {
  tableName: "ingredients",
  schema: "id, normalizedName, category",
};
