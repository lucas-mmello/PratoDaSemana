import { describe, expect, it } from 'vitest'
import type { MealPlan, Recipe } from '@backend/models'
import type { MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'
import { PlannedRecipeUpdateService } from '@backend/services/meal-planning/plannedRecipeUpdateService'

describe('PlannedRecipeUpdateService', () => {
  it('updates only future planned snapshots and preserves past and completed history', async () => {
    const item = { recipeId: 'r', recipeName: 'Antiga', servings: 1, ingredientSnapshot: [] }
    const plans: MealPlan[] = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map((date, index) => ({ id: String(index), date, categoryId: 'c', categoryName: 'Almoço', occurrence: 1, status: index === 3 ? 'completed' : 'planned', items: [{ ...item }], createdAt: '', updatedAt: '' }))
    const repository: MealPlanRepositoryContract = { findById: async (id) => plans.find((p) => p.id === id), listByDate: async (date) => plans.filter((p) => p.date === date), listRange: async () => plans, save: async (plan) => { plans[Number(plan.id)] = plan; return plan.id } }
    const recipe: Recipe = { id: 'r', name: 'Nova', servings: 3, ingredients: [{ ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 200, unit: 'g' }], steps: [], favorite: false, createdAt: '', updatedAt: '' }
    const service = new PlannedRecipeUpdateService(repository)
    expect(await service.updateFuture(recipe, '2026-12-18')).toBe(1)
    expect(plans.map((p) => p.items[0].recipeName)).toEqual(['Antiga', 'Antiga', 'Nova', 'Antiga'])
    expect(plans[2].items[0]).toMatchObject({ servings: 3, ingredientSnapshot: [{ ingredientName: 'Arroz', quantity: 200 }] })
  })
})
