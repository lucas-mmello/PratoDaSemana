import { DEFAULT_INGREDIENT_CATALOG } from '@backend/data/defaultIngredientCatalog'
import { normalizeText } from '@shared/utils/normalizeText'
import type { PratoDatabase } from '../db'
import type { Seeder } from './Seeder'

const CATALOG_VERSION_KEY = 'defaultIngredientCatalogVersion'
const CATALOG_VERSION = 1

/** Install once, preserving existing entries and respecting later user deletions. */
export class DefaultIngredientCatalogSeeder implements Seeder {
  async run(database: PratoDatabase): Promise<void> {
    await database.transaction('rw', database.ingredients, database.preferences, async () => {
      if (await database.preferences.get(CATALOG_VERSION_KEY)) return
      const existing = await database.ingredients.toArray()
      const ids = new Set(existing.map((item) => item.id))
      const identities = new Set(existing.map((item) => JSON.stringify([item.normalizedName, item.normalizedBrand ?? ''])))
      const timestamp = new Date().toISOString()
      const additions = DEFAULT_INGREDIENT_CATALOG.flatMap(([id, name, category]) => {
        const normalizedName = normalizeText(name)
        const identity = JSON.stringify([normalizedName, ''])
        if (ids.has(id) || identities.has(identity)) return []
        ids.add(id)
        identities.add(identity)
        return [{ id, name, normalizedName, normalizedBrand: '', category, aliases: [], normalizedAliases: [], createdAt: timestamp, updatedAt: timestamp }]
      })
      if (additions.length) await database.ingredients.bulkAdd(additions)
      await database.preferences.add({ key: CATALOG_VERSION_KEY, value: CATALOG_VERSION, updatedAt: timestamp })
    })
  }
}
