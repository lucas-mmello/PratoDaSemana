import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createShoppingItemsTableV1: TableSchemaMigration = {
  tableName: "shoppingItems",
  schema: "id, normalizedName, checked, source",
};
