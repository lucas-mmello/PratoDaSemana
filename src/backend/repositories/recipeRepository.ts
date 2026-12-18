import { db } from '@backend/database/db'
import { DexieRepository } from './Repository'
import type { Recipe, RecipeImageRecord } from '@backend/models'

export interface RecipeRepositoryContract {
  listActive(): Promise<Recipe[]>
  findById(id: string): Promise<Recipe | undefined>
  save(recipe: Recipe): Promise<string>
  saveWithImage(recipe: Recipe, image: RecipeImageRecord | null | undefined): Promise<string>
  archive(id: string, archivedAt?: string): Promise<number>
}

export class DexieRecipeRepository extends DexieRepository<Recipe, string, 'id'> implements RecipeRepositoryContract {
  constructor() { super(db.recipes) }

  async listActive(): Promise<Recipe[]> {
    const recipes = await this.table.filter((recipe) => !recipe.archivedAt).toArray()
    return recipes.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }

  async saveWithImage(recipe: Recipe, image: RecipeImageRecord | null | undefined): Promise<string> {
    await db.transaction('rw', db.recipes, db.recipeImages, async () => {
      await db.recipes.put(recipe)
      if (image === null) await db.recipeImages.delete(recipe.id)
      else if (image) await db.recipeImages.put(image)
    })
    return recipe.id
  }

  archive(id: string, archivedAt = new Date().toISOString()): Promise<number> {
    return db.recipes.update(id, { archivedAt, updatedAt: archivedAt })
  }
}

export const recipeRepository: RecipeRepositoryContract = new DexieRecipeRepository()
