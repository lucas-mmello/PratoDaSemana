import { describe, expect, it } from 'vitest'
import type { PantryItem } from '@backend/models'
import type { PantryRepositoryContract } from '@backend/repositories/pantryRepository'
import { PantryService } from '@backend/services/pantry/pantryService'

class MemoryPantry implements PantryRepositoryContract {
  items: PantryItem[] = []
  async list() { return this.items }
  async save(item: PantryItem) { this.items = [...this.items.filter((entry) => entry.id !== item.id), item]; return item.id }
  async delete(id: string) { this.items = this.items.filter((entry) => entry.id !== id) }
}

describe('PantryService', () => {
  it('consolidates same normalized ingredient and brand, converting compatible units', async () => {
    const repository = new MemoryPantry(); const service = new PantryService(repository)
    const first = await service.add({ ingredientName: 'Farinha', brand: 'Casa', quantity: 1, unit: 'kg' })
    const second = await service.add({ ingredientName: ' FARINHA ', brand: 'casa', quantity: 250, unit: 'g' })
    expect(first.id).toBe(second.id)
    expect(second).toMatchObject({ ingredientName: 'Farinha', normalizedBrand: 'casa', quantity: 1250, unit: 'g' })
  })
  it('keeps distinct brands and refuses invalid quantities', async () => {
    const service = new PantryService(new MemoryPantry())
    await service.add({ ingredientName: 'Leite', brand: 'A', quantity: 1, unit: 'l' })
    await service.add({ ingredientName: 'Leite', brand: 'B', quantity: 1, unit: 'l' })
    expect(await service.list()).toHaveLength(2)
    await expect(service.add({ ingredientName: 'Leite', quantity: 0, unit: 'l' })).rejects.toThrow('maior que zero')
  })
})
