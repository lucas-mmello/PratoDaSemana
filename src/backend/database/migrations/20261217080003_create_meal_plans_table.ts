import type { TableSchemaMigration } from "./TableSchemaMigration";
export const createMealPlansTableV1: TableSchemaMigration = {
  tableName: "mealPlans",
  schema: "id, date, category, status, [date+category]",
};
