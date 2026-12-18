import { Model } from './Model'
import type { PlannedRecipe } from './PlannedRecipe'
import type { RealizedRecipe } from './RealizedRecipe'
import type { Id } from './types'

export interface MealPlanRecord {
  id: Id; date: string; categoryId: Id; categoryName: string; occurrence: number; label?: string; note?: string
  status: 'planned' | 'completed' | 'skipped'; items: PlannedRecipe[]; actualItems?: RealizedRecipe[]
  origin?: 'planned' | 'unplanned'
  completedAt?: string; createdAt: string; updatedAt: string
}

export type MealPlan = MealPlanRecord
export class MealPlanModel extends Model<MealPlanRecord> implements MealPlanRecord {
  id!: Id; date!: string; categoryId!: Id; categoryName!: string; occurrence!: number; label?: string; note?: string
  status!: 'planned' | 'completed' | 'skipped'; items!: PlannedRecipe[]; actualItems?: RealizedRecipe[]
  origin?: 'planned' | 'unplanned'
  completedAt?: string; createdAt!: string; updatedAt!: string
  constructor(attributes: MealPlanRecord) { super(attributes); Object.assign(this, attributes) }
}
