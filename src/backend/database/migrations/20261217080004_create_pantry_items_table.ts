import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createPantryItemsTableV1: TableSchemaMigration = {
  tableName: "pantryItems",
  schema: "id, normalizedName",
};
