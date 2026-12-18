import { Model } from './Model'
import type { Id } from './types'

export interface IngredientRecord {
  id: Id; name: string; normalizedName: string; brand?: string; normalizedBrand: string
  aliases: string[]; normalizedAliases: string[]; category?: string; createdAt: string; updatedAt: string
}

export type Ingredient = IngredientRecord
export class IngredientModel extends Model<IngredientRecord> implements IngredientRecord {
  id!: Id; name!: string; normalizedName!: string; brand?: string; normalizedBrand!: string
  aliases!: string[]; normalizedAliases!: string[]; category?: string; createdAt!: string; updatedAt!: string
  constructor(attributes: IngredientRecord) { super(attributes); Object.assign(this, attributes) }
}
