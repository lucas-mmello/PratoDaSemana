import { Model } from './Model'
import type { Id } from './types'

export interface RecipeImageRecord { recipeId: Id; blob: Blob; mimeType: string; width: number; height: number; byteSize: number; updatedAt: string }
export type RecipeImage = RecipeImageRecord
export class RecipeImageModel extends Model<RecipeImageRecord> implements RecipeImageRecord {
  recipeId!: Id; blob!: Blob; mimeType!: string; width!: number; height!: number; byteSize!: number; updatedAt!: string
  constructor(attributes: RecipeImageRecord) { super(attributes); Object.assign(this, attributes) }
  override toRecord(): RecipeImageRecord { return { recipeId: this.recipeId, blob: this.blob, mimeType: this.mimeType, width: this.width, height: this.height, byteSize: this.byteSize, updatedAt: this.updatedAt } }
}
