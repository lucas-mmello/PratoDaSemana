import { describe, expect, it } from 'vitest'
import type { MealPlan, PantryItem, ShoppingItem, ShoppingList } from '@backend/models'
import type { MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'
import type { PantryRepositoryContract } from '@backend/repositories/pantryRepository'
import type { ShoppingRepositoryContract } from '@backend/repositories/shoppingRepository'
import { ShoppingGenerationService } from '@backend/services/shopping/shoppingGenerationService'

function setup() {
  const list: ShoppingList = { id: 'list', name: 'Semana', status: 'active', createdAt: '', updatedAt: '' }
  const items: ShoppingItem[] = []
  const ingredient = { ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 500, unit: 'g' }
  const plan: MealPlan = { id: 'plan', date: '2026-12-20', categoryId: 'c', categoryName: 'Almoço', occurrence: 1, status: 'planned', items: [{ recipeId: 'r', recipeName: 'Arroz', servings: 2, ingredientSnapshot: [ingredient, { ...ingredient, quantity: 0.5, unit: 'kg' }] }], createdAt: '', updatedAt: '' }
  const stock: PantryItem = { id: 'stock', ...ingredient, quantity: 250, unit: 'g', updatedAt: '' }
  const shopping: ShoppingRepositoryContract = { findById: async () => list, save: async () => list.id, lists: async () => [list], items: async () => items, allItems: async () => items, saveItem: async (item) => { const index = items.findIndex((i) => i.id === item.id); if (index < 0) items.push(item); else items[index] = item; return item.id }, deleteItem: async (id) => { const index = items.findIndex((i) => i.id === id); if (index >= 0) items.splice(index, 1) } }
  const plans: MealPlanRepositoryContract = { findById: async () => plan, listByDate: async () => [plan], listRange: async () => [plan], save: async () => plan.id }
  const pantry: PantryRepositoryContract = { list: async () => [stock], save: async () => stock.id, delete: async () => {} }
  return { service: new ShoppingGenerationService(shopping, plans, pantry), items, plan }
}

describe('ShoppingGenerationService', () => {
  it('consolidates compatible quantities, subtracts stock and is idempotent', async () => {
    const { service, items } = setup()
    const preview = await service.preview('list', '2026-12-19', '2026-12-21')
    expect(preview.requirements).toHaveLength(1)
    expect(preview.requirements[0]).toMatchObject({ quantity: 750, unit: 'g', sourceMealPlanIds: ['plan'] })
    await service.apply('list', '2026-12-19', '2026-12-21', {})
    await service.apply('list', '2026-12-19', '2026-12-21', {})
    expect(items).toHaveLength(1)
  })
  it('requires an explicit choice for a checked or edited item and preserves it when requested', async () => {
    const { service, items, plan } = setup()
    await service.apply('list', '2026-12-19', '2026-12-21', {})
    items[0].checked = true
    plan.items[0].ingredientSnapshot[0].quantity = 800
    const preview = await service.preview('list', '2026-12-19', '2026-12-21')
    expect(preview.conflicts).toHaveLength(1)
    await expect(service.apply('list', '2026-12-19', '2026-12-21', {})).rejects.toThrow('cada conflito')
    await service.apply('list', '2026-12-19', '2026-12-21', { [items[0].id]: 'keep' })
    expect(items[0]).toMatchObject({ checked: true, quantity: 750 })
  })
})
