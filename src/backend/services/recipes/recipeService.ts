import { RecipeImageModel, RecipeModel, type Recipe, type RecipeImageRecord, type RecipeIngredient, type RecipeStep } from '@backend/models'
import { createId } from '@shared/utils/createId'
import { normalizeText } from '@shared/utils/normalizeText'
import { recipeRepository, type RecipeRepositoryContract } from '@backend/repositories/recipeRepository'
import type { OptimizedRecipeImage } from './recipeImageService'

export interface RecipeDraft {
  id?: string
  name: string
  description?: string
  category?: string
  prepTimeMinutes?: number
  servings: number
  ingredients: RecipeIngredient[]
  steps: RecipeStep[]
  favorite?: boolean
}

export class RecipeService {
  constructor(private readonly repository: RecipeRepositoryContract) {}

  listActive(): Promise<Recipe[]> { return this.repository.listActive() }
  findById(id: string): Promise<Recipe | undefined> { return this.repository.findById(id) }

  async save(draft: RecipeDraft, image?: OptimizedRecipeImage | null): Promise<Recipe> {
    const name = draft.name.trim()
    if (!name) throw new Error('Informe o nome da receita.')
    if (!Number.isFinite(draft.servings) || draft.servings < 1) throw new Error('Informe ao menos 1 porção.')
    if (draft.prepTimeMinutes !== undefined && (!Number.isFinite(draft.prepTimeMinutes) || draft.prepTimeMinutes < 1)) throw new Error('O tempo de preparo deve ser maior que zero.')
    for (const ingredient of draft.ingredients) {
      if (ingredient.ingredientName.trim() && ingredient.quantity !== undefined && (!Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0)) {
        throw new Error(`Informe uma quantidade válida para ${ingredient.ingredientName.trim()} ou deixe a quantidade vazia.`)
      }
    }

    const existing = draft.id ? await this.repository.findById(draft.id) : undefined
    if (draft.id && !existing) throw new Error('Essa receita não foi encontrada.')
    const timestamp = new Date().toISOString()
    const ingredients = draft.ingredients
      .map((item) => ({ ...item, ingredientName: item.ingredientName.trim(), normalizedName: normalizeText(item.ingredientName), brand: item.brand?.trim() || undefined, normalizedBrand: normalizeText(item.brand ?? ''), note: item.note?.trim() || undefined }))
      .filter((item) => item.ingredientName)
    const steps = draft.steps.map((step, index) => ({ order: index + 1, instruction: step.instruction.trim() })).filter((step) => step.instruction)
    const recipe = new RecipeModel({
      id: existing?.id ?? createId(),
      name,
      description: draft.description?.trim() || undefined,
      category: draft.category?.trim() || undefined,
      prepTimeMinutes: draft.prepTimeMinutes && draft.prepTimeMinutes > 0 ? draft.prepTimeMinutes : undefined,
      servings: Math.floor(draft.servings),
      ingredients,
      steps,
      favorite: draft.favorite ?? existing?.favorite ?? false,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp
    })
    const imageRecord: RecipeImageRecord | null | undefined = image === null ? null : image ? new RecipeImageModel({
      recipeId: recipe.id, blob: image.blob, mimeType: image.mimeType, width: image.width, height: image.height, byteSize: image.byteSize, updatedAt: timestamp
    }).toRecord() : undefined
    await this.repository.saveWithImage(recipe.toRecord(), imageRecord)
    return recipe.toRecord()
  }

  async toggleFavorite(id: string): Promise<void> {
    const recipe = await this.repository.findById(id)
    if (!recipe) return
    await this.repository.save(new RecipeModel({ ...recipe, favorite: !recipe.favorite }).touch().toRecord())
  }

  async archive(id: string): Promise<void> {
    await this.repository.archive(id)
  }
}

export const recipeService = new RecipeService(recipeRepository)
