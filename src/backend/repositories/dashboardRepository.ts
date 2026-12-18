import { db } from '@backend/database/db'
import type { MealPlan } from '@backend/models'

export interface DashboardSnapshot {
  meals: MealPlan[]
  activeShoppingLists: number
  pendingShoppingItems: number
}

export interface DashboardRepositoryContract {
  load(startDate: string, endDate: string): Promise<DashboardSnapshot>
}

export class DexieDashboardRepository implements DashboardRepositoryContract {
  async load(startDate: string, endDate: string): Promise<DashboardSnapshot> {
    const [meals, lists, shoppingItems] = await Promise.all([
      db.mealPlans.where('date').between(startDate, endDate, true, true).toArray(),
      db.shoppingLists.where('status').equals('active').toArray(),
      db.shoppingItems.toArray()
    ])
    const activeListIds = new Set(lists.map((list) => list.id))
    return {
      meals,
      activeShoppingLists: lists.length,
      pendingShoppingItems: shoppingItems.filter((item) => activeListIds.has(item.listId) && !item.checked).length
    }
  }
}

export const dashboardRepository: DashboardRepositoryContract = new DexieDashboardRepository()
