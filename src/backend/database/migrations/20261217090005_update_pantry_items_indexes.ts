import type { TableSchemaMigration } from "./TableSchemaMigration";
export const updatePantryItemsIndexesV2: TableSchemaMigration = {
  tableName: "pantryItems",
  schema: "id, normalizedName, [normalizedName+normalizedBrand+unit]",
};
