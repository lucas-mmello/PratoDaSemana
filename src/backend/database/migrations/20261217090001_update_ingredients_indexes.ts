import type { TableSchemaMigration } from "./TableSchemaMigration";
export const updateIngredientsIndexesV2: TableSchemaMigration = {
  tableName: "ingredients",
  schema:
    "id, normalizedName, normalizedBrand, &[normalizedName+normalizedBrand], *normalizedAliases, category",
};
