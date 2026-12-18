import { Model } from './Model'
import type { Id } from './types'

export interface ShoppingListRecord { id: Id; name: string; status: 'active' | 'archived'; createdAt: string; updatedAt: string; archivedAt?: string }
export type ShoppingList = ShoppingListRecord
export class ShoppingListModel extends Model<ShoppingListRecord> implements ShoppingListRecord {
  id!: Id; name!: string; status!: 'active' | 'archived'; createdAt!: string; updatedAt!: string; archivedAt?: string
  constructor(attributes: ShoppingListRecord) { super(attributes); Object.assign(this, attributes) }
}
