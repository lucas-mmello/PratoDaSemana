import { INGREDIENT_CATALOG_BATCHES, type IngredientCatalogBatch } from '@backend/data/ingredientCatalogVersions'
import { normalizeText } from '@shared/utils/normalizeText'
import type { PratoDatabase } from '../db'
import type { Seeder } from './Seeder'

const CATALOG_VERSION_KEY = 'defaultIngredientCatalogVersion'

function identity(name: string, brand = ''): string {
  return JSON.stringify([normalizeText(name), normalizeText(brand)])
}

/** Append new catalog batches without changing any existing user records. */
export class DefaultIngredientCatalogSeeder implements Seeder {
  constructor(private readonly batches: readonly IngredientCatalogBatch[] = INGREDIENT_CATALOG_BATCHES) {}

  async run(database: PratoDatabase): Promise<void> {
    // Published batches must remain ordered and immutable.
    const catalogIds = new Set<string>()
    const catalogNames = new Set<string>()
    this.batches.forEach((batch, index) => {
      if (batch.version !== index + 1) throw new Error('Versões inválidas no catálogo de ingredientes.')
      for (const [id, name] of batch.entries) {
        const normalized = normalizeText(name)
        if (!id || !normalized || catalogIds.has(id) || catalogNames.has(normalized)) {
          throw new Error('Ingrediente duplicado ou inválido nos lotes do catálogo.')
        }
        catalogIds.add(id)
        catalogNames.add(normalized)
      }
    })
    const latest = this.batches.length
    await database.transaction('rw', database.ingredients, database.preferences, async () => {
      const marker = await database.preferences.get(CATALOG_VERSION_KEY)
      const installed = marker?.value ?? 0
      if (typeof installed !== 'number' || !Number.isSafeInteger(installed) || installed < 0) {
        throw new Error('Versão local do catálogo inválida.')
      }
      // Never downgrade a database opened by a newer app.
      if (installed >= latest) return

      const existing = await database.ingredients.toArray()
      const ids = new Set(existing.map((item) => item.id))
      const identities = new Set(existing.flatMap((item) =>
        [item.name, ...(item.aliases ?? [])].map((name) => identity(name, item.brand))
      ))
      const timestamp = new Date().toISOString()
      const additions = []
      for (const batch of this.batches) {
        if (batch.version <= installed) continue
        for (const [id, name, category, , catalogAliases = []] of batch.entries) {
          const key = identity(name)
          if (ids.has(id) || identities.has(key) || catalogAliases.some((alias) => identities.has(identity(alias)))) continue
          ids.add(id)
          identities.add(key)
          for (const alias of catalogAliases) identities.add(identity(alias))
          additions.push({
            id, name, normalizedName: normalizeText(name), normalizedBrand: '', category,
            aliases: [...catalogAliases], normalizedAliases: catalogAliases.map(normalizeText), createdAt: timestamp, updatedAt: timestamp
          })
        }
      }
      if (additions.length) await database.ingredients.bulkAdd(additions)
      await database.preferences.put({ key: CATALOG_VERSION_KEY, value: latest, updatedAt: timestamp })
    })
  }
}
