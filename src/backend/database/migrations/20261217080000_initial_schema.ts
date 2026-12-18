import type { MigrationDefinition } from "./MigrationDefinition";
import { collectSchemaChanges } from "./collectSchemaChanges";
import { createIngredientsTableV1 } from "./20261217080001_create_ingredients_table";
import { createRecipesTableV1 } from "./20261217080002_create_recipes_table";
import { createMealPlansTableV1 } from "./20261217080003_create_meal_plans_table";
import { createPantryItemsTableV1 } from "./20261217080004_create_pantry_items_table";
import { createShoppingItemsTableV1 } from "./20261217080005_create_shopping_items_table";
import { createPreferencesTableV1 } from "./20261217080006_create_preferences_table";

export const initialSchemaMigration: MigrationDefinition = {
  timestamp: "20261217080000",
  version: 1,
  schemaChanges: collectSchemaChanges([
    createIngredientsTableV1,
    createRecipesTableV1,
    createMealPlansTableV1,
    createPantryItemsTableV1,
    createShoppingItemsTableV1,
    createPreferencesTableV1,
  ]),
};
