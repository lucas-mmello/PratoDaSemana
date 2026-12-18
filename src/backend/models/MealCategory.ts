import { Model } from './Model'
import type { Id, MealCategoryIconKey } from './types'

export interface MealCategoryRecord {
  id: Id; name: string; normalizedName: string; iconKey: MealCategoryIconKey; sortOrder: number
  isDefault: boolean; createdAt: string; updatedAt: string; archivedAt?: string
}

export type MealCategoryDefinition = MealCategoryRecord
export class MealCategoryModel extends Model<MealCategoryRecord> implements MealCategoryRecord {
  id!: Id; name!: string; normalizedName!: string; iconKey!: MealCategoryIconKey; sortOrder!: number
  isDefault!: boolean; createdAt!: string; updatedAt!: string; archivedAt?: string
  constructor(attributes: MealCategoryRecord) { super(attributes); Object.assign(this, attributes) }
}
