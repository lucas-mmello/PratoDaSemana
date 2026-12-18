import { describe, expect, it } from 'vitest'
import type { ShoppingItem, ShoppingList } from '@backend/models'
import type { ShoppingRepositoryContract } from '@backend/repositories/shoppingRepository'
import { ShoppingService } from '@backend/services/shopping/shoppingService'

class MemoryShopping implements ShoppingRepositoryContract {
  listRecords: ShoppingList[] = []; itemRecords: ShoppingItem[] = []
  async findById(id: string) { return this.listRecords.find((list) => list.id === id) }
  async save(list: ShoppingList) { this.listRecords = [...this.listRecords.filter((entry) => entry.id !== list.id), list]; return list.id }
  async lists() { return this.listRecords }
  async items(listId: string) { return this.itemRecords.filter((item) => item.listId === listId) }
  async allItems() { return this.itemRecords }
  async saveItem(item: ShoppingItem) { this.itemRecords = [...this.itemRecords.filter((entry) => entry.id !== item.id), item]; return item.id }
  async deleteItem(id: string) { this.itemRecords = this.itemRecords.filter((item) => item.id !== id) }
}

describe('ShoppingService', () => {
  it('supports multiple lists and tracks checked or edited manual items', async () => {
    const repository = new MemoryShopping(); const service = new ShoppingService(repository)
    const first = await service.createList('Semana'); const second = await service.createList('Festa')
    const item = await service.addItem(first.id, { ingredientName: 'Tomate', quantity: 3, unit: 'un' })
    const checked = await service.updateItem(item.id, { checked: true })
    expect((await service.items(first.id))).toHaveLength(1)
    expect(await service.items(second.id)).toHaveLength(0)
    expect(checked).toMatchObject({ checked: true, source: 'manual', userEdited: false })
    const renamed = await service.updateItem(item.id, { ingredientName: 'Tomate italiano' })
    expect(renamed).toMatchObject({ normalizedName: 'tomate italiano', userEdited: true })
  })
  it('rejects an item for an archived list', async () => {
    const service = new ShoppingService(new MemoryShopping()); const list = await service.createList('Compra')
    await service.archiveList(list.id)
    await expect(service.addItem(list.id, { ingredientName: 'Arroz' })).rejects.toThrow('lista ativa')
  })
})
