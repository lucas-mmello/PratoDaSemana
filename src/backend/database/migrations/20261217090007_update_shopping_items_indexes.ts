import type { TableSchemaMigration } from "./TableSchemaMigration";
export const updateShoppingItemsIndexesV2: TableSchemaMigration = {
  tableName: "shoppingItems",
  schema: "id, listId, normalizedName, checked, source, [listId+checked]",
};
