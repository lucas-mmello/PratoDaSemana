import type { Id, IngredientDimension } from './types'

export interface RecipeIngredient {
  ingredientId?: Id; ingredientName: string; normalizedName: string; brand?: string; normalizedBrand: string
  quantity?: number; unit?: string; dimension?: IngredientDimension; note?: string
}
