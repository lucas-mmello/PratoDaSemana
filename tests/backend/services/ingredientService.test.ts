import { describe, expect, it } from 'vitest'
import type { Ingredient } from '@backend/models'
import { IngredientService } from '@backend/services/ingredients/ingredientService'
import type { IngredientRepositoryContract } from '@backend/repositories/ingredients/ingredientRepository'

class InMemoryIngredientRepository implements IngredientRepositoryContract {
  readonly records: Ingredient[] = []
  async list(): Promise<Ingredient[]> { return [...this.records] }
  async findById(id: string): Promise<Ingredient | undefined> { return this.records.find((item) => item.id === id) }
  async findByIdentity(normalizedName: string, normalizedBrand: string): Promise<Ingredient | undefined> {
    return this.records.find((item) => item.normalizedName === normalizedName && item.normalizedBrand === normalizedBrand)
  }
  async findByNameOrAlias(normalizedTerm: string): Promise<Ingredient[]> {
    return this.records.filter((item) => item.normalizedName === normalizedTerm || item.normalizedAliases.includes(normalizedTerm))
  }
  async save(ingredient: Ingredient): Promise<string> {
    const index = this.records.findIndex((item) => item.id === ingredient.id)
    if (index < 0) this.records.push(ingredient)
    else this.records[index] = ingredient
    return ingredient.id
  }
}

describe('IngredientService', () => {
  it('normalizes brand identity and deduplicates aliases by normalized value', async () => {
    const repository = new InMemoryIngredientRepository()
    const service = new IngredientService(repository)

    const ingredient = await service.create({
      name: '  Farinha de Trigo ',
      brand: ' Marca A ',
      aliases: ['Trigo', ' trigo ', 'FARINHA DE TRIGO', 'farinha comum']
    })

    expect(ingredient.normalizedName).toBe('farinha de trigo')
    expect(ingredient.normalizedBrand).toBe('marca a')
    expect(ingredient.aliases).toEqual(['Trigo', 'farinha comum'])
    expect(ingredient.normalizedAliases).toEqual(['trigo', 'farinha comum'])
  })

  it('permits the same ingredient name for different brands, but rejects the same identity', async () => {
    const repository = new InMemoryIngredientRepository()
    const service = new IngredientService(repository)
    await service.create({ name: 'Leite', brand: 'Marca A' })

    await expect(service.create({ name: 'leite', brand: 'marca a' })).rejects.toThrow('já existem no catálogo')
    await expect(service.create({ name: 'Leite', brand: 'Marca B' })).resolves.toMatchObject({ normalizedName: 'leite', normalizedBrand: 'marca b' })
  })

  it('adds a synonym once and ignores a normalized duplicate', async () => {
    const repository = new InMemoryIngredientRepository()
    const service = new IngredientService(repository)
    const created = await service.create({ name: 'Açúcar' })

    const withAlias = await service.addAlias(created.id, 'Refinado')
    const unchanged = await service.addAlias(created.id, ' refinado ')

    expect(withAlias.normalizedAliases).toEqual(['refinado'])
    expect(unchanged.aliases).toEqual(['Refinado'])
  })
})
