import { createId } from '@shared/utils/createId'
import { MealPlanModel, type MealPlan, type RealizedRecipe } from '@backend/models'
import { mealCategoryRepository, type MealCategoryRepositoryContract } from '@backend/repositories/meal-planning/mealCategoryRepository'
import { mealPlanRepository, type MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'
import { recipeService, type RecipeService } from '@backend/services/recipes/recipeService'

export class MealPlanService {
  constructor(
    private readonly planRepository: MealPlanRepositoryContract,
    private readonly categoryRepository: MealCategoryRepositoryContract,
    private readonly recipes: RecipeService
  ) {}

  listRange(startDate: string, endDate: string): Promise<MealPlan[]> {
    return this.planRepository.listRange(startDate, endDate)
  }

  async addOccurrence(date: string, categoryId: string, label?: string): Promise<MealPlan> {
    const parts = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(date)
    const year = parts ? Number(parts[1]) : 0
    const month = parts ? Number(parts[2]) : 0
    const day = parts ? Number(parts[3]) : 0
    const parsedDate = new Date(Date.UTC(year, month - 1, day))
    if (!parts || parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
      throw new Error('Informe uma data válida.')
    }

    const category = await this.categoryRepository.findById(categoryId)
    if (!category || category.archivedAt) throw new Error('Escolha uma categoria ativa.')

    const sameCategory = (await this.planRepository.listByDate(date)).filter((item) => item.categoryId === categoryId)
    const occurrence = sameCategory.reduce((max, item) => Math.max(max, item.occurrence), 0) + 1
    const timestamp = new Date().toISOString()
    const mealPlan = new MealPlanModel({
      id: createId(),
      date,
      categoryId: category.id,
      categoryName: category.name,
      occurrence,
      label: label?.trim() || undefined,
      status: 'planned',
      items: [],
      createdAt: timestamp,
      updatedAt: timestamp
    })

    await this.planRepository.save(mealPlan.toRecord())
    return mealPlan.toRecord()
  }

  async recordUnplannedMeal(date: string, categoryId: string, recipeId: string | undefined, recipeName: string, servings: number): Promise<MealPlan> {
    const parts = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(date)
    const year = parts ? Number(parts[1]) : 0; const month = parts ? Number(parts[2]) : 0; const day = parts ? Number(parts[3]) : 0
    const parsedDate = new Date(Date.UTC(year, month - 1, day))
    if (!parts || parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) throw new Error('Informe uma data válida.')
    const category = await this.categoryRepository.findById(categoryId)
    if (!category || category.archivedAt) throw new Error('Escolha uma categoria ativa.')
    const name = recipeName.trim()
    if (!name) throw new Error('Informe o nome da receita realizada.')
    if (!Number.isInteger(servings) || servings < 1 || servings > 100) throw new Error('Informe entre 1 e 100 porções consumidas.')
    const recipe = recipeId ? await this.recipes.findById(recipeId) : undefined
    if (recipeId && (!recipe || recipe.archivedAt)) throw new Error('Escolha uma receita ativa.')
    const timestamp = new Date().toISOString()
    const sameCategory = (await this.planRepository.listByDate(date)).filter((item) => item.categoryId === categoryId)
    const meal = new MealPlanModel({
      id: createId(), date, categoryId: category.id, categoryName: category.name,
      occurrence: sameCategory.reduce((max, item) => Math.max(max, item.occurrence), 0) + 1,
      label: name, origin: 'unplanned', status: 'completed', items: [],
      actualItems: [{ recipeId: recipe?.id, recipeName: recipe?.name ?? name, servings, ingredientSnapshot: recipe?.ingredients.map((item) => ({ ...item })) ?? [] }],
      completedAt: timestamp, createdAt: timestamp, updatedAt: timestamp
    })
    await this.planRepository.save(meal.toRecord())
    return meal.toRecord()
  }

  async addRecipe(planId: string, recipeId: string): Promise<MealPlan> {
    const [plan, recipe] = await Promise.all([
      this.planRepository.findById(planId),
      this.recipes.findById(recipeId)
    ])
    if (!plan) throw new Error('A refeição planejada não foi encontrada.')
    if (!recipe || recipe.archivedAt) throw new Error('Escolha uma receita ativa.')
    if (plan.items.some((item) => item.recipeId === recipe.id)) throw new Error('Essa receita já está nesta refeição.')

    const updated = new MealPlanModel({
      ...plan,
      items: [...plan.items, {
        recipeId: recipe.id,
        recipeName: recipe.name,
        servings: recipe.servings,
        ingredientSnapshot: recipe.ingredients.map((ingredient) => ({ ...ingredient }))
      }]
    }).touch()
    await this.planRepository.save(updated.toRecord())
    return updated.toRecord()
  }

  async removeRecipe(planId: string, recipeId: string): Promise<MealPlan> {
    const plan = await this.planRepository.findById(planId)
    if (!plan) throw new Error('A refeição planejada não foi encontrada.')
    const updated = new MealPlanModel({ ...plan, items: plan.items.filter((item) => item.recipeId !== recipeId) }).touch()
    await this.planRepository.save(updated.toRecord())
    return updated.toRecord()
  }

  async markCompleted(planId: string): Promise<MealPlan> {
    const plan = await this.planRepository.findById(planId)
    if (!plan) throw new Error('A refeição planejada não foi encontrada.')
    if (!plan.items.length) throw new Error('Adicione ao menos uma receita antes de marcar a refeição como realizada.')
    const completedAt = new Date().toISOString()
    const updated = new MealPlanModel({
      ...plan,
      status: 'completed',
      actualItems: plan.items.map((item) => ({ ...item, ingredientSnapshot: item.ingredientSnapshot.map((ingredient) => ({ ...ingredient })) })),
      completedAt
    }).touch(new Date(completedAt))
    await this.planRepository.save(updated.toRecord())
    return updated.toRecord()
  }

  async updateActualRecipe(planId: string, itemIndex: number, actualRecipe: RealizedRecipe): Promise<MealPlan> {
    const plan = await this.planRepository.findById(planId)
    if (!plan) throw new Error('A refeição planejada não foi encontrada.')
    if (plan.status !== 'completed' || !plan.actualItems) throw new Error('Marque a refeição como realizada antes de ajustar o consumo.')
    if (!Number.isInteger(itemIndex) || itemIndex < 0 || itemIndex >= plan.actualItems.length) throw new Error('A receita realizada não foi encontrada.')
    if (!Number.isFinite(actualRecipe.servings) || actualRecipe.servings < 1 || actualRecipe.servings > 100) throw new Error('Informe entre 1 e 100 porções consumidas.')
    for (const ingredient of actualRecipe.ingredientSnapshot) {
      if (ingredient.quantity !== undefined && (!Number.isFinite(ingredient.quantity) || ingredient.quantity < 0)) {
        throw new Error(`Informe uma quantidade válida para ${ingredient.ingredientName} ou deixe-a vazia.`)
      }
    }

    const actualItems = plan.actualItems.map((item, index) => index === itemIndex
      ? { ...actualRecipe, ingredientSnapshot: actualRecipe.ingredientSnapshot.map((ingredient) => ({ ...ingredient })) }
      : item)
    const updated = new MealPlanModel({ ...plan, actualItems }).touch()
    await this.planRepository.save(updated.toRecord())
    return updated.toRecord()
  }

  async markSkipped(planId: string): Promise<MealPlan> {
    const plan = await this.planRepository.findById(planId)
    if (!plan) throw new Error('A refeição planejada não foi encontrada.')
    const updated = new MealPlanModel({ ...plan, status: 'skipped', actualItems: undefined, completedAt: undefined }).touch()
    await this.planRepository.save(updated.toRecord())
    return updated.toRecord()
  }
}

export const mealPlanService = new MealPlanService(mealPlanRepository, mealCategoryRepository, recipeService)
