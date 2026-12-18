import { db } from '@backend/database/db'
import { DexieRepository } from '@backend/repositories/Repository'
import type { MealCategoryDefinition } from '@backend/models'

export interface MealCategoryRepositoryContract {
  listActive(): Promise<MealCategoryDefinition[]>
  listAll(): Promise<MealCategoryDefinition[]>
  findById(id: string): Promise<MealCategoryDefinition | undefined>
  findByName(normalizedName: string): Promise<MealCategoryDefinition | undefined>
  save(category: MealCategoryDefinition): Promise<string>
  archive(id: string, archivedAt: string): Promise<number>
}

export class DexieMealCategoryRepository extends DexieRepository<MealCategoryDefinition, string, 'id'> implements MealCategoryRepositoryContract {
  constructor() { super(db.mealCategories) }
  listActive(): Promise<MealCategoryDefinition[]> { return this.table.filter((category) => !category.archivedAt).toArray() }
  listAll(): Promise<MealCategoryDefinition[]> { return this.table.toArray() }
  findByName(normalizedName: string): Promise<MealCategoryDefinition | undefined> { return this.table.where('normalizedName').equals(normalizedName).first() }
  archive(id: string, archivedAt: string): Promise<number> { return this.table.update(id, { archivedAt, updatedAt: archivedAt }) }
}

export const mealCategoryRepository: MealCategoryRepositoryContract = new DexieMealCategoryRepository()
