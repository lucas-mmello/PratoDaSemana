import type { Recipe } from '@backend/models'
import { recipeImageRepository, type RecipeImageRepositoryContract } from '@backend/repositories/recipes/recipeImageRepository'
import { recipeService, type RecipeDraft, type RecipeService } from '@backend/services/recipes/recipeService'
import type { OptimizedRecipeImage } from '@backend/services/recipes/recipeImageService'
import { localDateKey, plannedRecipeUpdateService } from '@backend/services/meal-planning/plannedRecipeUpdateService'

export interface RecipeEditorData { recipe: Recipe; image: Blob | null }

/** Coordinates recipe workflows that span recipe records, images, and UI-facing actions. */
export class RecipeController {
  constructor(
    private readonly service: RecipeService,
    private readonly images: RecipeImageRepositoryContract
  ) {}

  list(): Promise<Recipe[]> { return this.service.listActive() }

  async loadImage(recipeId: string): Promise<Blob | null> {
    const image = await this.images.findByRecipeId(recipeId)
    return image?.blob ?? null
  }

  async loadEditor(id: string): Promise<RecipeEditorData | undefined> {
    const [recipe, image] = await Promise.all([this.service.findById(id), this.loadImage(id)])
    return recipe ? { recipe, image } : undefined
  }

  save(draft: RecipeDraft, image?: OptimizedRecipeImage | null): Promise<Recipe> { return this.service.save(draft, image) }
  async futurePlanDates(recipeId: string): Promise<string[]> {
    return (await plannedRecipeUpdateService.futurePlans(recipeId, localDateKey())).map((plan) => plan.date).sort()
  }
  async saveWithFutureChoice(draft: RecipeDraft, image: OptimizedRecipeImage | null | undefined, updateFuture: boolean): Promise<Recipe> {
    const recipe = await this.service.save(draft, image)
    if (draft.id && updateFuture) await plannedRecipeUpdateService.updateFuture(recipe, localDateKey())
    return recipe
  }
  toggleFavorite(id: string): Promise<void> { return this.service.toggleFavorite(id) }
  archive(id: string): Promise<void> { return this.service.archive(id) }
}

export const recipeController = new RecipeController(recipeService, recipeImageRepository)
