import type { MigrationDefinition } from "./MigrationDefinition";
import { collectSchemaChanges } from "./collectSchemaChanges";
import { updateIngredientsIndexesV2 } from "./20261217090001_update_ingredients_indexes";
import { createRecipeImagesTableV2 } from "./20261217090002_create_recipe_images_table";
import { createMealCategoriesTableV2 } from "./20261217090003_create_meal_categories_table";
import { updateMealPlansIndexesV2 } from "./20261217090004_update_meal_plans_indexes";
import { updatePantryItemsIndexesV2 } from "./20261217090005_update_pantry_items_indexes";
import { createShoppingListsTableV2 } from "./20261217090006_create_shopping_lists_table";
import { updateShoppingItemsIndexesV2 } from "./20261217090007_update_shopping_items_indexes";
import { createId } from "@shared/utils/createId";
import { normalizeText } from "@shared/utils/normalizeText";
import { DEFAULT_MEAL_CATEGORIES } from "@backend/services/meal-planning/defaultCategories";
import type {
  Ingredient,
  MealCategoryDefinition,
  MealPlan,
  Recipe,
  RecipeImage,
  ShoppingItem,
  ShoppingList,
} from "@backend/models";

interface LegacyIngredient {
  id: string;
  name: string;
  normalizedName?: string;
  category?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface LegacyRecipeIngredient {
  ingredientId?: string;
  ingredientName: string;
  normalizedName: string;
  brand?: string;
  normalizedBrand?: string;
  quantity?: number;
  unit?: string;
  note?: string;
}

interface LegacyRecipe extends Omit<Recipe, "ingredients"> {
  ingredients?: LegacyRecipeIngredient[];
  imageBlob?: Blob;
}

interface LegacyMealPlan extends Omit<
  MealPlan,
  "categoryId" | "categoryName" | "occurrence" | "items" | "actualItems"
> {
  category: string;
  items: {
    recipeId: string;
    recipeName: string;
    servings: number;
    ingredientSnapshot: LegacyRecipeIngredient[];
  }[];
}

interface LegacyPantryItem {
  id: string;
  ingredientId?: string;
  ingredientName: string;
  normalizedName: string;
  brand?: string;
  normalizedBrand?: string;
  quantity: number;
  unit: string;
  updatedAt: string;
  [key: string]: unknown;
}

interface LegacyShoppingItem {
  id: string;
  ingredientId?: string;
  ingredientName: string;
  normalizedName: string;
  brand?: string;
  normalizedBrand?: string;
  quantity?: number;
  unit?: string;
  category?: string;
  checked: boolean;
  source: "manual" | "planner";
  sourceMealPlanIds?: string[];
  userEdited?: boolean;
  updatedAt?: string;
  [key: string]: unknown;
}

const LEGACY_SHOPPING_LIST_ID = "d81ffad0-68e5-5d98-89db-603f76e94328";

const legacyCategoryIds: Record<string, string> = {
  breakfast: "53484f79-2137-57f0-8380-aee834cfd475",
  lunch: "1b033bff-4406-507d-8245-7840be29cb95",
  snack: "00238e62-8fa3-52c1-acee-c31226c203af",
  dinner: "f46ae0b0-d476-5930-ae98-851860d08d18",
};

function addBrandSnapshot<
  T extends { brand?: string; normalizedBrand?: string },
>(item: T): T & { normalizedBrand: string } {
  return {
    ...item,
    brand: item.brand,
    normalizedBrand: item.normalizedBrand ?? normalizeText(item.brand ?? ""),
  };
}

export const addCurrentSchemaMigration: MigrationDefinition = {
  timestamp: "20261217090000",
  version: 2,
  schemaChanges: collectSchemaChanges([
    updateIngredientsIndexesV2,
    createRecipeImagesTableV2,
    createMealCategoriesTableV2,
    updateMealPlansIndexesV2,
    updatePantryItemsIndexesV2,
    createShoppingListsTableV2,
    updateShoppingItemsIndexesV2,
  ]),
  async upgrade(transaction) {
    const timestamp = new Date().toISOString();
    const categoryByName = new Map<string, MealCategoryDefinition>();
    const seededCategories = DEFAULT_MEAL_CATEGORIES.map((category) => ({
      ...category,
      createdAt: timestamp,
      updatedAt: timestamp,
    }));
    for (const category of seededCategories)
      categoryByName.set(category.normalizedName, category);

    const legacyIngredients = (await transaction
      .table("ingredients")
      .toArray()) as LegacyIngredient[];
    const canonicalIngredients = new Map<string, Ingredient>();
    const ingredientIdMap = new Map<string, string>();

    for (const legacy of legacyIngredients) {
      const name = legacy.name.trim();
      const normalizedName = legacy.normalizedName || normalizeText(name);
      const identity = `${normalizedName}\u0000`;
      const existing = canonicalIngredients.get(identity);
      if (existing) {
        ingredientIdMap.set(legacy.id, existing.id);
        if (
          name &&
          normalizeText(name) !== existing.normalizedName &&
          !existing.normalizedAliases.includes(normalizeText(name))
        ) {
          existing.aliases.push(name);
          existing.normalizedAliases.push(normalizeText(name));
        }
        continue;
      }
      const upgraded: Ingredient = {
        id: legacy.id,
        name,
        normalizedName,
        normalizedBrand: "",
        aliases: [],
        normalizedAliases: [],
        category: legacy.category,
        createdAt: legacy.createdAt ?? timestamp,
        updatedAt: legacy.updatedAt ?? timestamp,
      };
      canonicalIngredients.set(identity, upgraded);
      ingredientIdMap.set(legacy.id, legacy.id);
    }

    const normalizedIngredients = Array.from(canonicalIngredients.values());
    await transaction.table("ingredients").clear();
    if (normalizedIngredients.length)
      await transaction.table("ingredients").bulkPut(normalizedIngredients);

    const legacyRecipes = (await transaction
      .table("recipes")
      .toArray()) as LegacyRecipe[];
    const imageRows: RecipeImage[] = [];
    const upgradedRecipes = legacyRecipes.map((recipe) => {
      if (recipe.imageBlob instanceof Blob) {
        imageRows.push({
          recipeId: recipe.id,
          blob: recipe.imageBlob,
          mimeType: recipe.imageBlob.type || "image/jpeg",
          width: 0,
          height: 0,
          byteSize: recipe.imageBlob.size,
          updatedAt: recipe.updatedAt,
        });
      }
      const { imageBlob: _imageBlob, ...withoutImage } = recipe;
      return {
        ...withoutImage,
        ingredients: (recipe.ingredients ?? []).map((item) => ({
          ...addBrandSnapshot(item),
          ingredientId: item.ingredientId
            ? (ingredientIdMap.get(item.ingredientId) ?? item.ingredientId)
            : undefined,
        })),
      } as Recipe;
    });
    if (imageRows.length)
      await transaction.table("recipeImages").bulkPut(imageRows);
    if (upgradedRecipes.length)
      await transaction.table("recipes").bulkPut(upgradedRecipes);

    const legacyPlans = (await transaction
      .table("mealPlans")
      .toArray()) as LegacyMealPlan[];
    const upgradedPlans: MealPlan[] = legacyPlans.map((plan) => {
      const categoryKey = normalizeText(plan.category);
      const legacyKey = plan.category.toLocaleLowerCase("en");
      const defaultId = legacyCategoryIds[legacyKey];
      let category = defaultId
        ? seededCategories.find((item) => item.id === defaultId)
        : categoryByName.get(categoryKey);
      if (!category) {
        category = {
          id: createId(),
          name: plan.category,
          normalizedName: categoryKey,
          iconKey: "utensils",
          sortOrder: 100 + categoryByName.size,
          isDefault: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        categoryByName.set(categoryKey, category);
      }
      return {
        ...plan,
        categoryId: category.id,
        categoryName: category.name,
        occurrence: 1,
        items: plan.items.map((item) => ({
          ...item,
          ingredientSnapshot: item.ingredientSnapshot.map((ingredient) => ({
            ...addBrandSnapshot(ingredient),
            ingredientId: ingredient.ingredientId
              ? (ingredientIdMap.get(ingredient.ingredientId) ??
                ingredient.ingredientId)
              : undefined,
          })),
        })),
        actualItems:
          plan.status === "completed"
            ? plan.items.map((item) => ({
                ...item,
                ingredientSnapshot: item.ingredientSnapshot.map(
                  (ingredient) => ({
                    ...addBrandSnapshot(ingredient),
                    ingredientId: ingredient.ingredientId
                      ? (ingredientIdMap.get(ingredient.ingredientId) ??
                        ingredient.ingredientId)
                      : undefined,
                  }),
                ),
              }))
            : undefined,
      };
    });
    const extraCategories = Array.from(categoryByName.values()).filter(
      (category) => !seededCategories.some((seed) => seed.id === category.id),
    );
    if (extraCategories.length)
      await transaction.table("mealCategories").bulkPut(extraCategories);
    if (upgradedPlans.length)
      await transaction.table("mealPlans").bulkPut(upgradedPlans);

    const legacyPantry = (await transaction
      .table("pantryItems")
      .toArray()) as LegacyPantryItem[];
    const upgradedPantry = legacyPantry.map((item) => ({
      ...addBrandSnapshot(item),
      ingredientId: item.ingredientId
        ? (ingredientIdMap.get(item.ingredientId) ?? item.ingredientId)
        : undefined,
    }));
    if (upgradedPantry.length)
      await transaction.table("pantryItems").bulkPut(upgradedPantry);

    const legacyShopping = (await transaction
      .table("shoppingItems")
      .toArray()) as LegacyShoppingItem[];
    if (legacyShopping.length) {
      const shoppingList: ShoppingList = {
        id: LEGACY_SHOPPING_LIST_ID,
        name: "Lista importada",
        status: "active",
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await transaction.table("shoppingLists").put(shoppingList);
      const upgradedShopping: ShoppingItem[] = legacyShopping.map((item) => ({
        ...addBrandSnapshot(item),
        id: String(item.id ?? createId()),
        listId: shoppingList.id,
        ingredientId: item.ingredientId
          ? (ingredientIdMap.get(item.ingredientId) ?? item.ingredientId)
          : undefined,
        sourceMealPlanIds: Array.isArray(item.sourceMealPlanIds)
          ? (item.sourceMealPlanIds as string[])
          : [],
        userEdited: Boolean(item.userEdited),
        updatedAt: String(item.updatedAt ?? timestamp),
        checked: Boolean(item.checked),
        source: item.source === "planner" ? "planner" : "manual",
      }));
      await transaction.table("shoppingItems").bulkPut(upgradedShopping);
    }
  },
};
