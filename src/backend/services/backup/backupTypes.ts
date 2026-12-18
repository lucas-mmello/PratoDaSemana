import type { AppPreference, Ingredient, MealCategoryDefinition, MealPlan, PantryItem, Recipe, RecipeImage, ShoppingItem, ShoppingList } from '@backend/models'

export interface BackupTables {
  ingredients: Ingredient[]; recipes: Recipe[]; recipeImages: RecipeImage[]; mealCategories: MealCategoryDefinition[]
  mealPlans: MealPlan[]; pantryItems: PantryItem[]; shoppingLists: ShoppingList[]; shoppingItems: ShoppingItem[]; preferences: AppPreference[]
}
export const BACKUP_TABLES = ['ingredients', 'recipes', 'recipeImages', 'mealCategories', 'mealPlans', 'pantryItems', 'shoppingLists', 'shoppingItems', 'preferences'] as const
export type BackupTable = typeof BACKUP_TABLES[number]
export type BackupRecord = BackupTables[BackupTable][number]
export interface BackupRepositoryContract {
  read(): Promise<BackupTables>
  write(tables: BackupTables, replace: boolean): Promise<void>
}
export function recordKey(table: BackupTable, record: BackupRecord): string {
  if (table === 'preferences') return (record as AppPreference).key
  if (table === 'recipeImages') return (record as RecipeImage).recipeId
  return (record as Exclude<BackupRecord, AppPreference | RecipeImage>).id
}
export function emptyBackupTables(): BackupTables {
  return { ingredients: [], recipes: [], recipeImages: [], mealCategories: [], mealPlans: [], pantryItems: [], shoppingLists: [], shoppingItems: [], preferences: [] }
}
