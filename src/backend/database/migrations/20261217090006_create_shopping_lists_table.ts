import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createShoppingListsTableV2: TableSchemaMigration = {
  tableName: "shoppingLists",
  schema: "id, status, createdAt, updatedAt",
};
