import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import type { PratoDatabase } from '@backend/database/db'
import { registerDatabaseMigrations } from '@backend/database/migrations'
import { DatabaseSeeder } from '@backend/database/seeders/DatabaseSeeder'
import { DEFAULT_MEAL_CATEGORIES } from '@backend/services/meal-planning/defaultCategories'
import { collectSchemaChanges } from '@backend/database/migrations/collectSchemaChanges'
import type { TableSchemaMigration } from '@backend/database/migrations/TableSchemaMigration'
import { DEFAULT_INGREDIENT_CATALOG } from '@backend/data/defaultIngredientCatalog'
import { BRAZILIAN_INGREDIENT_CATALOG } from '@backend/data/brazilianIngredientCatalog'

const databaseNames: string[] = []

function newDatabase(name: string): Dexie {
  const database = new Dexie(name)
  registerDatabaseMigrations(database)
  databaseNames.push(name)
  return database
}

afterEach(async () => {
  for (const name of databaseNames.splice(0)) await Dexie.delete(name)
})

describe('migration schema actions', () => {
  it('collects table changes and rejects two actions targeting the same table in one version', () => {
    const actions: TableSchemaMigration[] = [
      { tableName: 'recipes', schema: 'id, name, updatedAt' },
      { tableName: 'recipeImages', schema: 'recipeId' }
    ]
    expect(collectSchemaChanges(actions)).toEqual({ recipes: 'id, name, updatedAt', recipeImages: 'recipeId' })
    expect(() => collectSchemaChanges([
      { tableName: 'recipes', schema: 'id, name' },
      { tableName: 'recipes', schema: 'id, favorite' }
    ])).toThrow('declarada mais de uma vez')
  })

  it('migrates a legacy v1 database and runs default seeders idempotently', async () => {
    const name = `migration-test-${crypto.randomUUID()}`
    databaseNames.push(name)
    const legacy = new Dexie(name)
    legacy.version(1).stores({
      ingredients: 'id, normalizedName, category',
      recipes: 'id, name, favorite, archivedAt, updatedAt',
      mealPlans: 'id, date, category, status, [date+category]',
      pantryItems: 'id, normalizedName',
      shoppingItems: 'id, normalizedName, checked, source',
      preferences: 'key'
    })
    await legacy.open()

    const duplicateIngredients = [
      { id: 'ingredient-a', name: 'Farinha', normalizedName: 'farinha', category: 'grãos', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      { id: 'ingredient-b', name: 'Farinha', normalizedName: 'farinha', category: 'grãos', createdAt: '2026-01-01', updatedAt: '2026-01-01' }
    ]
    await legacy.table('ingredients').bulkPut(duplicateIngredients)
    await legacy.table('recipes').put({
      id: 'recipe-1', name: 'Pão simples', servings: 2, favorite: false, createdAt: '2026-01-01', updatedAt: '2026-01-01',
      ingredients: [{ ingredientId: 'ingredient-b', ingredientName: 'Farinha', normalizedName: 'farinha', quantity: 200, unit: 'g' }],
      steps: [], imageBlob: new Blob(['image-data'], { type: 'image/png' })
    })
    await legacy.table('mealPlans').put({
      id: 'meal-1', date: '2026-12-21', category: 'lunch', status: 'planned', createdAt: '2026-01-01', updatedAt: '2026-01-01',
      items: [{ recipeId: 'recipe-1', recipeName: 'Pão simples', servings: 2, ingredientSnapshot: [{ ingredientId: 'ingredient-b', ingredientName: 'Farinha', normalizedName: 'farinha', quantity: 200, unit: 'g' }] }]
    })
    await legacy.table('shoppingItems').put({
      id: 'shopping-1', ingredientId: 'ingredient-b', ingredientName: 'Farinha', normalizedName: 'farinha',
      checked: false, source: 'manual', updatedAt: '2026-01-01'
    })
    legacy.close()

    const current = newDatabase(name)
    await current.open()
    await new DatabaseSeeder(current as PratoDatabase).run()
    await new DatabaseSeeder(current as PratoDatabase).run()

    const ingredients = await current.table('ingredients').toArray()
    const recipe = await current.table('recipes').get('recipe-1')
    const image = await current.table('recipeImages').get('recipe-1')
    const meal = await current.table('mealPlans').get('meal-1')
    const shoppingItem = await current.table('shoppingItems').get('shopping-1')

    expect(current.verno).toBe(2)
    expect(ingredients).toHaveLength(DEFAULT_INGREDIENT_CATALOG.length + BRAZILIAN_INGREDIENT_CATALOG.length + 1)
    expect(recipe?.ingredients[0].ingredientId).toBe('ingredient-a')
    expect(recipe).not.toHaveProperty('imageBlob')
    expect(image?.mimeType).toBe('image/png')
    expect(meal).toMatchObject({ categoryId: DEFAULT_MEAL_CATEGORIES[1].id, categoryName: 'Almoço', occurrence: 1 })
    expect(meal?.items[0].ingredientSnapshot[0].ingredientId).toBe('ingredient-a')
    expect(shoppingItem?.listId).toBeTruthy()
    expect(await current.table('mealCategories').count()).toBe(DEFAULT_MEAL_CATEGORIES.length)
    expect(await current.table('preferences').get('plannedRecipeEditBehavior')).toMatchObject({ value: 'ask' })

    await current.table('preferences').put({ key: 'plannedRecipeEditBehavior', value: 'keep-snapshot', updatedAt: new Date().toISOString() })
    await new DatabaseSeeder(current as PratoDatabase).run()
    expect(await current.table('preferences').get('plannedRecipeEditBehavior')).toMatchObject({ value: 'keep-snapshot' })
    current.close()
  })

  it('creates a fresh database with the latest schema without running legacy conversion', async () => {
    const database = newDatabase(`fresh-test-${crypto.randomUUID()}`)
    await database.open()
    await new DatabaseSeeder(database as PratoDatabase).run()

    expect(database.verno).toBe(2)
    expect(database.tables.map((table) => table.name)).toEqual(expect.arrayContaining([
      'ingredients', 'recipes', 'recipeImages', 'mealCategories', 'mealPlans', 'pantryItems', 'shoppingLists', 'shoppingItems', 'preferences'
    ]))
    expect(await database.table('recipes').count()).toBe(0)
    expect(await database.table('ingredients').count()).toBe(DEFAULT_INGREDIENT_CATALOG.length + BRAZILIAN_INGREDIENT_CATALOG.length)
    expect(DEFAULT_INGREDIENT_CATALOG.length).toBeGreaterThan(200)
    const [id] = DEFAULT_INGREDIENT_CATALOG[0]
    await database.table('ingredients').delete(id)
    await new DatabaseSeeder(database as PratoDatabase).run()
    expect(await database.table('ingredients').get(id)).toBeUndefined()
    database.close()
  })
})
