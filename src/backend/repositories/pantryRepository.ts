import { db } from '@backend/database/db'
import { DexieRepository } from './Repository'
import type { PantryItem } from '@backend/models'

export interface PantryRepositoryContract { list(): Promise<PantryItem[]>; save(item: PantryItem): Promise<string>; delete(id: string): Promise<void> }
export class DexiePantryRepository extends DexieRepository<PantryItem, string, 'id'> implements PantryRepositoryContract {
  constructor() { super(db.pantryItems) }
  list(): Promise<PantryItem[]> { return this.table.orderBy('normalizedName').toArray() }
}
export const pantryRepository: PantryRepositoryContract = new DexiePantryRepository()
