import type { MealPlan, Recipe } from '@backend/models'
import { mealPlanRepository, type MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'

export class PlannedRecipeUpdateService {
  constructor(private readonly repository: MealPlanRepositoryContract) {}

  async futurePlans(recipeId: string, today: string): Promise<MealPlan[]> {
    const plans = await this.repository.listRange(today, '9999-12-31')
    return plans.filter((plan) => plan.date > today && plan.status === 'planned' && plan.origin !== 'unplanned' && plan.items.some((item) => item.recipeId === recipeId))
  }

  async updateFuture(recipe: Recipe, today: string): Promise<number> {
    const plans = await this.futurePlans(recipe.id, today)
    const timestamp = new Date().toISOString()
    for (const plan of plans) {
      const items = plan.items.map((item) => item.recipeId === recipe.id
        ? { ...item, recipeName: recipe.name, servings: recipe.servings, ingredientSnapshot: recipe.ingredients.map((ingredient) => ({ ...ingredient })) }
        : item)
      await this.repository.save({ ...plan, items, updatedAt: timestamp })
    }
    return plans.length
  }
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export const plannedRecipeUpdateService = new PlannedRecipeUpdateService(mealPlanRepository)
