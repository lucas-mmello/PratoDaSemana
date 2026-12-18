import { db } from '@backend/database/db'
import { DexieRepository } from '@backend/repositories/Repository'
import type { Ingredient } from '@backend/models'

export interface IngredientRepositoryContract {
  list(): Promise<Ingredient[]>
  findById(id: string): Promise<Ingredient | undefined>
  findByIdentity(normalizedName: string, normalizedBrand: string): Promise<Ingredient | undefined>
  findByNameOrAlias(normalizedTerm: string): Promise<Ingredient[]>
  save(ingredient: Ingredient): Promise<string>
}

export class DexieIngredientRepository extends DexieRepository<Ingredient, string, 'id'> implements IngredientRepositoryContract {
  constructor() { super(db.ingredients) }

  list(): Promise<Ingredient[]> { return this.table.orderBy('normalizedName').toArray() }

  findByIdentity(normalizedName: string, normalizedBrand: string): Promise<Ingredient | undefined> {
    return db.ingredients.where('[normalizedName+normalizedBrand]').equals([normalizedName, normalizedBrand]).first()
  }

  async findByNameOrAlias(normalizedTerm: string): Promise<Ingredient[]> {
    const [nameMatches, aliasMatches] = await Promise.all([
      db.ingredients.where('normalizedName').equals(normalizedTerm).toArray(),
      db.ingredients.where('normalizedAliases').equals(normalizedTerm).toArray()
    ])
    return Array.from(new Map([...nameMatches, ...aliasMatches].map((ingredient) => [ingredient.id, ingredient])).values())
  }
}

export const ingredientRepository: IngredientRepositoryContract = new DexieIngredientRepository()
