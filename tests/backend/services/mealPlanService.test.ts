import { describe, expect, it } from 'vitest'
import type { MealCategoryDefinition, MealPlan, Recipe, RecipeImageRecord } from '@backend/models'
import type { MealCategoryRepositoryContract } from '@backend/repositories/meal-planning/mealCategoryRepository'
import type { MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'
import type { RecipeRepositoryContract } from '@backend/repositories/recipeRepository'
import { MealPlanService } from '@backend/services/meal-planning/mealPlanService'
import { RecipeService } from '@backend/services/recipes/recipeService'

const now = '2026-12-18T12:00:00.000Z'
const category: MealCategoryDefinition = {
  id: 'category-lunch', name: 'Almoço', normalizedName: 'almoco', iconKey: 'soup', sortOrder: 10,
  isDefault: true, createdAt: now, updatedAt: now
}

const recipeA: Recipe = {
  id: 'recipe-a', name: 'Arroz', servings: 2,
  ingredients: [{ ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 100, unit: 'g' }],
  steps: [], favorite: false, createdAt: now, updatedAt: now
}
const recipeB: Recipe = { ...recipeA, id: 'recipe-b', name: 'Feijão' }

class InMemoryPlanRepository implements MealPlanRepositoryContract {
  readonly records = new Map<string, MealPlan>()
  async findById(id: string): Promise<MealPlan | undefined> { return this.records.get(id) }
  async listByDate(date: string): Promise<MealPlan[]> { return [...this.records.values()].filter((plan) => plan.date === date) }
  async listRange(startDate: string, endDate: string): Promise<MealPlan[]> {
    return [...this.records.values()].filter((plan) => plan.date >= startDate && plan.date <= endDate)
  }
  async save(plan: MealPlan): Promise<string> { this.records.set(plan.id, plan); return plan.id }
}

class InMemoryCategoryRepository implements MealCategoryRepositoryContract {
  async listActive(): Promise<MealCategoryDefinition[]> { return [category] }
  async listAll(): Promise<MealCategoryDefinition[]> { return [category] }
  async findById(id: string): Promise<MealCategoryDefinition | undefined> { return id === category.id ? category : undefined }
  async findByName(): Promise<MealCategoryDefinition | undefined> { return undefined }
  async save(): Promise<string> { return category.id }
  async archive(): Promise<number> { return 0 }
}

class InMemoryRecipeRepository implements RecipeRepositoryContract {
  readonly records = new Map([[recipeA.id, recipeA], [recipeB.id, recipeB]])
  async listActive(): Promise<Recipe[]> { return [...this.records.values()] }
  async findById(id: string): Promise<Recipe | undefined> { return this.records.get(id) }
  async save(recipe: Recipe): Promise<string> { this.records.set(recipe.id, recipe); return recipe.id }
  async saveWithImage(recipe: Recipe, _image: RecipeImageRecord | null | undefined): Promise<string> { return this.save(recipe) }
  async archive(): Promise<number> { return 0 }
}

function setup() {
  const plans = new InMemoryPlanRepository()
  const recipes = new RecipeService(new InMemoryRecipeRepository())
  const service = new MealPlanService(plans, new InMemoryCategoryRepository(), recipes)
  return { plans, service }
}

describe('MealPlanService', () => {
  it('records a completed meal outside the plan with recipe and consumption snapshots', async () => {
    const { service, plans } = setup()
    const record = await service.recordUnplannedMeal('2026-12-21', category.id, recipeA.id, recipeA.name, 3)
    expect(record).toMatchObject({ origin: 'unplanned', status: 'completed', items: [], actualItems: [{ recipeId: recipeA.id, recipeName: recipeA.name, servings: 3 }] })
    expect(record.actualItems?.[0].ingredientSnapshot[0].ingredientName).toBe('Arroz')
    expect(plans.records.get(record.id)).toEqual(record)
    await expect(service.recordUnplannedMeal('2026-02-30', category.id, undefined, 'Lanche', 1)).rejects.toThrow('data válida')
    await expect(service.recordUnplannedMeal('2026-12-21', category.id, undefined, 'Lanche', 0)).rejects.toThrow('1 e 100')
  })

  it('validates calendar dates and allows repeated category occurrences', async () => {
    const { service, plans } = setup()
    await expect(service.addOccurrence('2026-02-30', category.id)).rejects.toThrow('data válida')

    const first = await service.addOccurrence('2026-12-21', category.id)
    const second = await service.addOccurrence('2026-12-21', category.id, 'Almoço tardio')

    expect(first.occurrence).toBe(1)
    expect(second.occurrence).toBe(2)
    expect(await service.listRange('2026-12-21', '2026-12-21')).toHaveLength(2)
    expect(plans.records.size).toBe(2)
  })

  it('adds multiple recipe snapshots and marks the planned meal as realized', async () => {
    const { service } = setup()
    const plan = await service.addOccurrence('2026-12-21', category.id)
    await service.addRecipe(plan.id, recipeA.id)
    const withSecondRecipe = await service.addRecipe(plan.id, recipeB.id)

    expect(withSecondRecipe.items.map((item) => item.recipeName)).toEqual(['Arroz', 'Feijão'])
    await expect(service.addRecipe(plan.id, recipeA.id)).rejects.toThrow('já está nesta refeição')

    const completed = await service.markCompleted(plan.id)
    expect(completed.status).toBe('completed')
    expect(completed.actualItems).toEqual(completed.items)
    expect(completed.completedAt).toBeTruthy()
  })

  it('does not mark an empty plan as realized and clears actual records when skipped', async () => {
    const { service } = setup()
    const plan = await service.addOccurrence('2026-12-21', category.id)
    await expect(service.markCompleted(plan.id)).rejects.toThrow('Adicione ao menos uma receita')
    await service.addRecipe(plan.id, recipeA.id)
    await service.markCompleted(plan.id)

    const skipped = await service.markSkipped(plan.id)
    expect(skipped.status).toBe('skipped')
    expect(skipped.actualItems).toBeUndefined()
    expect(skipped.completedAt).toBeUndefined()
  })

  it('updates measured servings and ingredient quantities without changing the planned snapshot', async () => {
    const { service } = setup()
    const plan = await service.addOccurrence('2026-12-21', category.id)
    await service.addRecipe(plan.id, recipeA.id)
    await service.markCompleted(plan.id)
    const actualItem = { ...recipeA, recipeId: recipeA.id, recipeName: recipeA.name, servings: 1 }

    const updated = await service.updateActualRecipe(plan.id, 0, {
      recipeId: recipeA.id,
      recipeName: recipeA.name,
      servings: 1,
      ingredientSnapshot: [{ ...recipeA.ingredients[0], quantity: 35 }]
    })

    expect(updated.items[0].servings).toBe(2)
    expect(updated.actualItems?.[0]).toMatchObject({ recipeName: actualItem.recipeName, servings: 1 })
    expect(updated.actualItems?.[0].ingredientSnapshot[0].quantity).toBe(35)
    await expect(service.updateActualRecipe(plan.id, 0, {
      recipeName: recipeA.name, recipeId: recipeA.id, servings: 1,
      ingredientSnapshot: [{ ...recipeA.ingredients[0], quantity: -2 }]
    })).rejects.toThrow('quantidade válida')
  })
})
