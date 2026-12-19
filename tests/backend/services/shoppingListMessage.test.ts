import { describe, expect, it } from 'vitest'
import type { ShoppingItem, ShoppingList } from '@backend/models'
import { formatShoppingList } from '@backend/services/whatsapp/shoppingListMessage'

const list: ShoppingList = { id: 'list', name: 'Semana', status: 'active', createdAt: '', updatedAt: '' }
const item: ShoppingItem = { id: 'item', listId: 'list', ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 2, unit: 'kg', checked: false, source: 'manual', sourceMealPlanIds: [], userEdited: false, updatedAt: '' }

describe('formatShoppingList', () => {
  it('includes only pending items from the selected list by default', () => {
    const text = formatShoppingList(list, [item, { ...item, id: 'checked', ingredientName: 'Leite', checked: true }, { ...item, listId: 'other', ingredientName: 'Feijão' }], false)
    expect(text).toContain('☐ Arroz — 2 kg')
    expect(text).not.toContain('Leite')
    expect(text).not.toContain('Feijão')
  })
  it('can include checked items and handles empty lists', () => {
    expect(formatShoppingList(list, [{ ...item, checked: true }], true)).toContain('☑ Arroz')
    expect(formatShoppingList(list, [], false)).toBe('')
  })
})
