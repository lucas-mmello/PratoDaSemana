import { PantryItemModel, type PantryItem } from '@backend/models'
import { pantryRepository, type PantryRepositoryContract } from '@backend/repositories/pantryRepository'
import { normalizeText } from '@shared/utils/normalizeText'
import { createId } from '@shared/utils/createId'
import { convertQuantity, normalizeQuantity } from '@backend/services/ingredients/units'

export class PantryService {
  constructor(private readonly repository: PantryRepositoryContract) {}
  list(): Promise<PantryItem[]> { return this.repository.list() }
  async add(input: Omit<PantryItem, 'id' | 'normalizedName' | 'normalizedBrand' | 'updatedAt'>): Promise<PantryItem> {
    const name = input.ingredientName.trim(); const brand = input.brand?.trim() || undefined
    if (!name) throw new Error('Informe o ingrediente.')
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) throw new Error('Informe uma quantidade maior que zero.')
    const normalizedName = normalizeText(name); const normalizedBrand = normalizeText(brand ?? '')
    const items = await this.repository.list()
    const existing = items.find((item) => item.normalizedName === normalizedName && item.normalizedBrand === normalizedBrand && convertQuantity(1, item.unit as never, input.unit as never) !== undefined)
    const timestamp = new Date().toISOString()
    if (existing) {
      const converted = convertQuantity(input.quantity, input.unit as never, existing.unit as never)
      const updated = new PantryItemModel({ ...existing, quantity: existing.quantity + (converted ?? input.quantity), updatedAt: timestamp }).toRecord()
      await this.repository.save(updated); return updated
    }
    const normalized = normalizeQuantity(input.quantity, input.unit as never)
    const item = new PantryItemModel({ ...input, id: createId(), ingredientName: name, brand, normalizedName, normalizedBrand, quantity: normalized.quantity, unit: normalized.unit, updatedAt: timestamp }).toRecord()
    await this.repository.save(item); return item
  }
  async remove(id: string): Promise<void> { await this.repository.delete(id) }
}
export const pantryService = new PantryService(pantryRepository)
