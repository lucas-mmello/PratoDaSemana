import { ShoppingItemModel, type ShoppingItem, type UnitCode } from '@backend/models'
import { shoppingRepository, type ShoppingRepositoryContract } from '@backend/repositories/shoppingRepository'
import { pantryRepository, type PantryRepositoryContract } from '@backend/repositories/pantryRepository'
import { mealPlanRepository, type MealPlanRepositoryContract } from '@backend/repositories/meal-planning/mealPlanRepository'
import { convertQuantity, normalizeQuantity } from '@backend/services/ingredients/units'
import { createId } from '@shared/utils/createId'

type Requirement = Pick<ShoppingItem, 'ingredientId' | 'ingredientName' | 'normalizedName' | 'brand' | 'normalizedBrand' | 'quantity' | 'unit' | 'generationKey' | 'sourceMealPlanIds'>
export interface ShoppingConflict { item: ShoppingItem; proposed?: Requirement }
export interface ShoppingPreview { requirements: Requirement[]; conflicts: ShoppingConflict[] }
export type ConflictChoice = 'keep' | 'use-plan'

function normalizedAmount(quantity?: number, unit?: string): { quantity?: number; unit?: string } {
  if (quantity === undefined || !unit) return { quantity, unit }
  return normalizeQuantity(quantity, unit as UnitCode)
}
function key(name: string, brand: string, unit?: string) { return JSON.stringify([name, brand, unit ?? '']) }
function itemKey(item: ShoppingItem) { return item.generationKey ?? key(item.normalizedName, item.normalizedBrand, normalizedAmount(1, item.unit).unit) }
function differs(item: ShoppingItem, proposed?: Requirement) {
  return !proposed || item.ingredientName !== proposed.ingredientName || item.normalizedBrand !== proposed.normalizedBrand || item.quantity !== proposed.quantity || item.unit !== proposed.unit
}

export class ShoppingGenerationService {
  constructor(private readonly shopping: ShoppingRepositoryContract, private readonly plans: MealPlanRepositoryContract, private readonly pantry: PantryRepositoryContract) {}

  async preview(listId: string, start: string, end: string): Promise<ShoppingPreview> {
    const list = await this.shopping.findById(listId)
    if (!list || list.status !== 'active') throw new Error('Escolha uma lista ativa.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) throw new Error('Informe um período válido.')
    const [plans, pantry, items] = await Promise.all([this.plans.listRange(start, end), this.pantry.list(), this.shopping.items(listId)])
    const grouped = new Map<string, Requirement>()
    for (const plan of plans.filter((p) => p.status === 'planned' && p.origin !== 'unplanned')) {
      for (const recipe of plan.items) for (const ingredient of recipe.ingredientSnapshot) {
        const amount = normalizedAmount(ingredient.quantity, ingredient.unit)
        const generationKey = key(ingredient.normalizedName, ingredient.normalizedBrand, amount.unit)
        const current = grouped.get(generationKey)
        if (current) {
          current.quantity = current.quantity === undefined || amount.quantity === undefined ? undefined : current.quantity + amount.quantity
          if (!current.sourceMealPlanIds.includes(plan.id)) current.sourceMealPlanIds.push(plan.id)
        } else grouped.set(generationKey, { ingredientId: ingredient.ingredientId, ingredientName: ingredient.ingredientName, normalizedName: ingredient.normalizedName, brand: ingredient.brand, normalizedBrand: ingredient.normalizedBrand, ...amount, generationKey, sourceMealPlanIds: [plan.id] })
      }
    }
    for (const [generationKey, requirement] of grouped) {
      if (requirement.quantity === undefined || !requirement.unit) continue
      let available = 0
      for (const stock of pantry.filter((p) => p.normalizedName === requirement.normalizedName && p.normalizedBrand === requirement.normalizedBrand)) {
        available += convertQuantity(stock.quantity, stock.unit as UnitCode, requirement.unit as UnitCode) ?? 0
      }
      requirement.quantity = Math.max(0, requirement.quantity - available)
      if (!requirement.quantity) grouped.delete(generationKey)
    }
    const conflicts: ShoppingConflict[] = []
    for (const item of items.filter((i) => i.source === 'planner' && (i.checked || i.userEdited))) {
      const proposed = grouped.get(itemKey(item))
      if (differs(item, proposed)) conflicts.push({ item, proposed })
    }
    return { requirements: [...grouped.values()], conflicts }
  }

  async apply(listId: string, start: string, end: string, choices: Record<string, ConflictChoice>): Promise<void> {
    const preview = await this.preview(listId, start, end)
    if (preview.conflicts.some(({ item }) => !choices[item.id])) throw new Error('Escolha como resolver cada conflito antes de continuar.')
    const items = (await this.shopping.items(listId)).filter((i) => i.source === 'planner')
    const desired = new Map(preview.requirements.map((r) => [r.generationKey!, r]))
    const timestamp = new Date().toISOString()
    for (const item of items) {
      const match = desired.get(itemKey(item)); const conflict = preview.conflicts.some((c) => c.item.id === item.id)
      if (match) desired.delete(itemKey(item))
      if (conflict && choices[item.id] === 'keep') continue
      if (!match) { await this.shopping.deleteItem(item.id); continue }
      if (item.checked || item.userEdited) { if (!conflict) continue }
      await this.shopping.saveItem(new ShoppingItemModel({ ...item, ...match, checked: false, userEdited: false, updatedAt: timestamp }).toRecord())
    }
    for (const requirement of desired.values()) await this.shopping.saveItem(new ShoppingItemModel({ ...requirement, id: createId(), listId, source: 'planner', checked: false, userEdited: false, updatedAt: timestamp }).toRecord())
  }
}
export const shoppingGenerationService = new ShoppingGenerationService(shoppingRepository, mealPlanRepository, pantryRepository)
