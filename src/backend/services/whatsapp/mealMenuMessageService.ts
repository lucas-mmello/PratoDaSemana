import type { MealPlan, Recipe } from '@backend/models'
import { mealPlanService, type MealPlanService } from '@backend/services/meal-planning/mealPlanService'
import { recipeService, type RecipeService } from '@backend/services/recipes/recipeService'

function displayDate(date: string): string {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

export function formatMealMenu(plans: MealPlan[], recipes: Recipe[], includeRecipes: boolean): string {
  const planned = plans.filter((plan) => plan.origin !== 'unplanned' && plan.status !== 'skipped' && plan.items.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.categoryName.localeCompare(b.categoryName, 'pt-BR') || a.occurrence - b.occurrence)
  if (!planned.length) throw new Error('Nenhuma refeição com receitas neste período.')
  const lines = ['*Cardápio · Prato da Semana*']
  let date = ''
  const usedRecipes = new Map<string, string>()
  for (const plan of planned) {
    if (plan.date !== date) { date = plan.date; lines.push('', `*${displayDate(date)}*`) }
    lines.push(`${plan.categoryName}${plan.label ? ` · ${plan.label}` : ''}`)
    for (const item of plan.items) {
      lines.push(`• ${item.recipeName} (${item.servings} ${item.servings === 1 ? 'porção' : 'porções'})`)
      usedRecipes.set(item.recipeId, item.recipeName)
    }
  }
  if (includeRecipes) {
    lines.push('', '*Receitas*')
    const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))
    for (const [id, name] of usedRecipes) {
      const recipe = byId.get(id)
      lines.push('', `*${name}*`)
      if (!recipe) { lines.push('Receita indisponível no catálogo.'); continue }
      if (recipe.ingredients.length) {
        lines.push('Ingredientes')
        for (const ingredient of recipe.ingredients) {
          const amount = [ingredient.quantity, ingredient.unit].filter((part) => part !== undefined && part !== '').join(' ')
          lines.push(`• ${amount ? `${amount} ` : ''}${ingredient.ingredientName}${ingredient.note ? ` (${ingredient.note})` : ''}`)
        }
      }
      if (recipe.steps.length) {
        lines.push('Modo de preparo')
        recipe.steps.forEach((step, index) => lines.push(`${index + 1}. ${step.instruction}`))
      }
    }
  }
  return lines.join('\n')
}

export class MealMenuMessageService {
  constructor(private readonly plans: Pick<MealPlanService, 'listRange'>, private readonly recipes: Pick<RecipeService, 'findById'>) {}

  async prepare(start: string, end: string, includeRecipes: boolean): Promise<string> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) throw new Error('Informe um período válido.')
    const plans = await this.plans.listRange(start, end)
    const ids = includeRecipes ? [...new Set(plans.filter((plan) => plan.origin !== 'unplanned' && plan.status !== 'skipped').flatMap((plan) => plan.items.map((item) => item.recipeId)))] : []
    const recipes = (await Promise.all(ids.map((id) => this.recipes.findById(id)))).filter((recipe): recipe is Recipe => Boolean(recipe))
    return formatMealMenu(plans, recipes, includeRecipes)
  }
}

export const mealMenuMessageService = new MealMenuMessageService(mealPlanService, recipeService)
