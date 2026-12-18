import { createId } from '@shared/utils/createId'
import { normalizeText } from '@shared/utils/normalizeText'
import { ingredientRepository, type IngredientRepositoryContract } from '@backend/repositories/ingredients/ingredientRepository'
import { IngredientModel, type Ingredient } from '@backend/models'

export interface NewIngredient {
  name: string
  brand?: string
  category?: string
  aliases?: string[]
}

export class IngredientService {
  constructor(private readonly repository: IngredientRepositoryContract) {}

  list(): Promise<Ingredient[]> { return this.repository.list() }

  async create(input: NewIngredient): Promise<Ingredient> {
    const name = input.name.trim()
    const normalizedName = normalizeText(name)
    const brand = input.brand?.trim() || undefined
    const normalizedBrand = normalizeText(brand ?? '')
    if (!normalizedName) throw new Error('Informe o nome do ingrediente.')

    const existing = await this.repository.findByIdentity(normalizedName, normalizedBrand)
    if (existing) throw new Error('Esse ingrediente e essa marca já existem no catálogo.')

    const aliasesByNormalized = new Map<string, string>()
    for (const aliasInput of input.aliases ?? []) {
      const alias = aliasInput.trim()
      const normalizedAlias = normalizeText(alias)
      if (normalizedAlias && normalizedAlias !== normalizedName && !aliasesByNormalized.has(normalizedAlias)) {
        aliasesByNormalized.set(normalizedAlias, alias)
      }
    }
    const aliases = Array.from(aliasesByNormalized.values())
    const normalizedAliases = Array.from(aliasesByNormalized.keys())
    const timestamp = new Date().toISOString()
    const ingredient = new IngredientModel({
      id: createId(),
      name,
      normalizedName,
      brand,
      normalizedBrand,
      aliases,
      normalizedAliases,
      category: input.category?.trim() || undefined,
      createdAt: timestamp,
      updatedAt: timestamp
    })

    await this.repository.save(ingredient.toRecord())
    return ingredient.toRecord()
  }

  findByNameOrAlias(term: string): Promise<Ingredient[]> {
    const normalizedTerm = normalizeText(term)
    return normalizedTerm ? this.repository.findByNameOrAlias(normalizedTerm) : Promise.resolve([])
  }

  async suggest(term: string): Promise<Ingredient[]> {
    const normalizedTerm = normalizeText(term)
    if (normalizedTerm.length < 2) return []
    return (await this.repository.list()).filter((ingredient) =>
      ingredient.normalizedName.includes(normalizedTerm)
      || ingredient.normalizedBrand.includes(normalizedTerm)
      || ingredient.normalizedAliases.some((alias) => alias.includes(normalizedTerm))
    ).slice(0, 8)
  }

  async addAlias(ingredientId: string, aliasInput: string): Promise<Ingredient> {
    const ingredient = await this.repository.findById(ingredientId)
    if (!ingredient) throw new Error('O ingrediente não foi encontrado.')

    const alias = aliasInput.trim()
    const normalizedAlias = normalizeText(alias)
    if (!normalizedAlias) throw new Error('Informe um sinônimo.')
    if (normalizedAlias === ingredient.normalizedName || ingredient.normalizedAliases.includes(normalizedAlias)) return ingredient

    const updated = new IngredientModel({
      ...ingredient,
      aliases: [...ingredient.aliases, alias],
      normalizedAliases: [...ingredient.normalizedAliases, normalizedAlias],
      updatedAt: new Date().toISOString()
    })
    await this.repository.save(updated.toRecord())
    return updated.toRecord()
  }
}

export const ingredientService = new IngredientService(ingredientRepository)
