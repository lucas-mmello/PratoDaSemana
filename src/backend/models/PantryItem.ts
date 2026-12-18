import { Model } from './Model'
import type { Id } from './types'

export interface PantryItemRecord { id: Id; ingredientId?: Id; ingredientName: string; normalizedName: string; brand?: string; normalizedBrand: string; quantity: number; unit: string; updatedAt: string }
export type PantryItem = PantryItemRecord
export class PantryItemModel extends Model<PantryItemRecord> implements PantryItemRecord {
  id!: Id; ingredientId?: Id; ingredientName!: string; normalizedName!: string; brand?: string; normalizedBrand!: string; quantity!: number; unit!: string; updatedAt!: string
  constructor(attributes: PantryItemRecord) { super(attributes); Object.assign(this, attributes) }
}
