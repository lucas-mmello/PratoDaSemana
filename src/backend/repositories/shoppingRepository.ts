import { db } from '@backend/database/db'
import { DexieRepository } from './Repository'
import type { ShoppingItem, ShoppingList } from '@backend/models'

export interface ShoppingRepositoryContract {
  findById(id: string): Promise<ShoppingList | undefined>; save(list: ShoppingList): Promise<string>; lists(): Promise<ShoppingList[]>; items(listId: string): Promise<ShoppingItem[]>; allItems(): Promise<ShoppingItem[]>; saveItem(item: ShoppingItem): Promise<string>; deleteItem(id: string): Promise<void>
}
export class DexieShoppingRepository extends DexieRepository<ShoppingList, string, 'id'> implements ShoppingRepositoryContract {
  constructor() { super(db.shoppingLists) }
  lists(): Promise<ShoppingList[]> { return db.shoppingLists.orderBy('createdAt').reverse().toArray() }
  items(listId: string): Promise<ShoppingItem[]> { return db.shoppingItems.where('listId').equals(listId).toArray() }
  allItems(): Promise<ShoppingItem[]> { return db.shoppingItems.toArray() }
  saveItem(item: ShoppingItem): Promise<string> { return db.shoppingItems.put(item) }
  async deleteItem(id: string): Promise<void> { await db.shoppingItems.delete(id) }
}
export const shoppingRepository: ShoppingRepositoryContract = new DexieShoppingRepository()
