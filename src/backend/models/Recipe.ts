import { Model } from './Model'
import type { RecipeIngredient } from './RecipeIngredient'
import type { RecipeStep } from './RecipeStep'
import type { Id } from './types'

export interface RecipeRecord {
  id: Id; name: string; description?: string; category?: string; prepTimeMinutes?: number; servings: number
  ingredients: RecipeIngredient[]; steps: RecipeStep[]; favorite: boolean; archivedAt?: string; createdAt: string; updatedAt: string
}

export type Recipe = RecipeRecord
export class RecipeModel extends Model<RecipeRecord> implements RecipeRecord {
  id!: Id; name!: string; description?: string; category?: string; prepTimeMinutes?: number; servings!: number
  ingredients!: RecipeIngredient[]; steps!: RecipeStep[]; favorite!: boolean; archivedAt?: string; createdAt!: string; updatedAt!: string
  constructor(attributes: RecipeRecord) { super(attributes); Object.assign(this, attributes) }
}
