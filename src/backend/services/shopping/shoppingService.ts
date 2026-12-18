import { ShoppingItemModel, ShoppingListModel, type ShoppingItem, type ShoppingList } from '@backend/models'
import { shoppingRepository, type ShoppingRepositoryContract } from '@backend/repositories/shoppingRepository'
import { createId } from '@shared/utils/createId'
import { normalizeText } from '@shared/utils/normalizeText'

export class ShoppingService {
  constructor(private readonly repository: ShoppingRepositoryContract) {}
  lists(): Promise<ShoppingList[]> { return this.repository.lists() }
  items(listId: string): Promise<ShoppingItem[]> { return this.repository.items(listId) }
  async createList(name: string): Promise<ShoppingList> {
    const cleanName = name.trim(); if (!cleanName) throw new Error('Informe o nome da lista.')
    const timestamp = new Date().toISOString()
    const list = new ShoppingListModel({ id: createId(), name: cleanName, status: 'active', createdAt: timestamp, updatedAt: timestamp }).toRecord()
    await this.repository.save(list); return list
  }
  async archiveList(id: string): Promise<void> {
    const list = await this.repository.findById(id); if (!list) throw new Error('A lista não foi encontrada.')
    const timestamp = new Date().toISOString()
    await this.repository.save(new ShoppingListModel({ ...list, status: 'archived', archivedAt: timestamp, updatedAt: timestamp }).toRecord())
  }
  async addItem(listId: string, input: { ingredientName: string; brand?: string; quantity?: number; unit?: string; category?: string }): Promise<ShoppingItem> {
    const list = await this.repository.findById(listId); if (!list || list.status !== 'active') throw new Error('Escolha uma lista ativa.')
    const name = input.ingredientName.trim(); if (!name) throw new Error('Informe o nome do item.')
    if (input.quantity !== undefined && (!Number.isFinite(input.quantity) || input.quantity <= 0)) throw new Error('Informe uma quantidade maior que zero.')
    const timestamp = new Date().toISOString()
    const item = new ShoppingItemModel({ id: createId(), listId, ingredientName: name, normalizedName: normalizeText(name), brand: input.brand?.trim() || undefined, normalizedBrand: normalizeText(input.brand ?? ''), quantity: input.quantity, unit: input.unit, category: input.category?.trim() || undefined, checked: false, source: 'manual', sourceMealPlanIds: [], userEdited: false, updatedAt: timestamp }).toRecord()
    await this.repository.saveItem(item); return item
  }
  async updateItem(id: string, changes: Partial<Pick<ShoppingItem, 'quantity' | 'unit' | 'checked' | 'ingredientName' | 'brand'>>): Promise<ShoppingItem> {
    const item = (await this.repository.allItems()).find((candidate) => candidate.id === id); if (!item) throw new Error('O item não foi encontrado.')
    if (changes.ingredientName !== undefined && !changes.ingredientName.trim()) throw new Error('Informe o nome do item.')
    if (changes.quantity !== undefined && (!Number.isFinite(changes.quantity) || changes.quantity <= 0)) throw new Error('Informe uma quantidade maior que zero.')
    const updated = new ShoppingItemModel({ ...item, ...changes, ingredientName: (changes.ingredientName ?? item.ingredientName).trim(), normalizedName: normalizeText(changes.ingredientName ?? item.ingredientName), normalizedBrand: normalizeText(changes.brand ?? item.brand ?? ''), userEdited: Object.keys(changes).some((key) => key !== 'checked') || item.userEdited, updatedAt: new Date().toISOString() }).toRecord()
    await this.repository.saveItem(updated); return updated
  }
  deleteItem(id: string): Promise<void> { return this.repository.deleteItem(id) }
}
export const shoppingService = new ShoppingService(shoppingRepository)
