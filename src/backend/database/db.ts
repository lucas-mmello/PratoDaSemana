import Dexie, { type EntityTable } from 'dexie'
import type { AppPreference, Ingredient, MealCategoryDefinition, MealPlan, PantryItem, Recipe, RecipeImage, ShoppingItem, ShoppingList } from '@backend/models'
import { registerDatabaseMigrations } from './migrations'

export class PratoDatabase extends Dexie {
  ingredients!: EntityTable<Ingredient, 'id'>
  recipes!: EntityTable<Recipe, 'id'>
  recipeImages!: EntityTable<RecipeImage, 'recipeId'>
  mealCategories!: EntityTable<MealCategoryDefinition, 'id'>
  mealPlans!: EntityTable<MealPlan, 'id'>
  pantryItems!: EntityTable<PantryItem, 'id'>
  shoppingLists!: EntityTable<ShoppingList, 'id'>
  shoppingItems!: EntityTable<ShoppingItem, 'id'>
  preferences!: EntityTable<AppPreference, 'key'>

  constructor(name = 'prato-da-semana') {
    super(name)
    registerDatabaseMigrations(this)
  }
}

export const db = new PratoDatabase()
