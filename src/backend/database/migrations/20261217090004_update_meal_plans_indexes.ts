import type { TableSchemaMigration } from "./TableSchemaMigration";
export const updateMealPlansIndexesV2: TableSchemaMigration = {
  tableName: "mealPlans",
  schema:
    "id, date, categoryId, categoryName, status, &[date+categoryId+occurrence]",
};
