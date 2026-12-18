import { Model } from './Model'
import type { Id } from './types'

export interface ShoppingItemRecord {
  id: Id; listId: Id; ingredientId?: Id; ingredientName: string; normalizedName: string; brand?: string; normalizedBrand: string
  quantity?: number; unit?: string; category?: string; checked: boolean; source: 'manual' | 'planner'
  sourceMealPlanIds: Id[]; generationKey?: string; userEdited: boolean; updatedAt: string
}
export type ShoppingItem = ShoppingItemRecord
export class ShoppingItemModel extends Model<ShoppingItemRecord> implements ShoppingItemRecord {
  id!: Id; listId!: Id; ingredientId?: Id; ingredientName!: string; normalizedName!: string; brand?: string; normalizedBrand!: string
  quantity?: number; unit?: string; category?: string; checked!: boolean; source!: 'manual' | 'planner'; sourceMealPlanIds!: Id[]; generationKey?: string; userEdited!: boolean; updatedAt!: string
  constructor(attributes: ShoppingItemRecord) { super(attributes); Object.assign(this, attributes) }
}
