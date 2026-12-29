import { DEFAULT_INGREDIENT_CATALOG } from './defaultIngredientCatalog'
import { BRAZILIAN_INGREDIENT_CATALOG } from './brazilianIngredientCatalog'

export type IngredientCatalogEntry = readonly [id: string, name: string, category: string, sourceId: number | null, aliases?: readonly string[]]
export interface IngredientCatalogBatch {
  readonly version: number
  readonly entries: readonly IngredientCatalogEntry[]
}

// Keep published batches immutable. Add a new batch for each catalog expansion.
export const INGREDIENT_CATALOG_BATCHES: readonly IngredientCatalogBatch[] = [
  { version: 1, entries: DEFAULT_INGREDIENT_CATALOG },
  { version: 2, entries: BRAZILIAN_INGREDIENT_CATALOG }
]
