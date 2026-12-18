import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createMealCategoriesTableV2: TableSchemaMigration = {
  tableName: "mealCategories",
  schema: "id, &normalizedName, sortOrder, archivedAt",
};
