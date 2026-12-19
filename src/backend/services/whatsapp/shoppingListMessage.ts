import type { ShoppingItem, ShoppingList } from '@backend/models'

export function formatShoppingList(list: ShoppingList, items: ShoppingItem[], includeChecked: boolean): string {
  const visible = items.filter((item) => item.listId === list.id && (includeChecked || !item.checked))
  const lines = [`Lista de compras · ${list.name}`]
  for (const item of visible) {
    const amount = item.quantity === undefined ? '' : [item.quantity, item.unit].filter((part) => part !== undefined && part !== '').join(' ')
    const name = `${item.ingredientName}${item.brand ? ` · ${item.brand}` : ''}`
    lines.push(`${item.checked ? '☑' : '☐'} ${name}${amount ? ` — ${amount}` : ''}`)
  }
  return visible.length ? lines.join('\n') : ''
}
