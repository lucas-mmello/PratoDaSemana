import { db } from '@backend/database/db'
import { DexieRepository } from '@backend/repositories/Repository'
import type { MealPlan } from '@backend/models'

export interface MealPlanRepositoryContract {
  findById(id: string): Promise<MealPlan | undefined>
  listByDate(date: string): Promise<MealPlan[]>
  listRange(startDate: string, endDate: string): Promise<MealPlan[]>
  save(mealPlan: MealPlan): Promise<string>
}

export class DexieMealPlanRepository extends DexieRepository<MealPlan, string, 'id'> implements MealPlanRepositoryContract {
  constructor() { super(db.mealPlans) }
  findById(id: string): Promise<MealPlan | undefined> { return this.table.get(id) }
  listByDate(date: string): Promise<MealPlan[]> { return this.table.where('date').equals(date).toArray() }
  listRange(startDate: string, endDate: string): Promise<MealPlan[]> { return this.table.where('date').between(startDate, endDate, true, true).toArray() }
}

export const mealPlanRepository: MealPlanRepositoryContract = new DexieMealPlanRepository()
