import { db } from '@backend/database/db'
import { DexieRepository } from '@backend/repositories/Repository'
import type { RecipeImage } from '@backend/models'

export interface RecipeImageRepositoryContract {
  findByRecipeId(recipeId: string): Promise<RecipeImage | undefined>
  save(image: RecipeImage): Promise<string>
  remove(recipeId: string): Promise<void>
}

export class DexieRecipeImageRepository extends DexieRepository<RecipeImage, string, 'recipeId'> implements RecipeImageRepositoryContract {
  constructor() { super(db.recipeImages) }
  findByRecipeId(recipeId: string): Promise<RecipeImage | undefined> { return this.findById(recipeId) }
  remove(recipeId: string): Promise<void> { return this.delete(recipeId) }
}

export const recipeImageRepository: RecipeImageRepositoryContract = new DexieRecipeImageRepository()
