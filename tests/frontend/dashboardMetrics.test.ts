import { describe, expect, it } from 'vitest'
import type { MealPlan } from '@backend/models'
import { summarize } from '@frontend/features/dashboard/DashboardPage'

describe('dashboard meal metrics', () => {
  it('counts unplanned meals in realized totals but excludes them from planned adherence and buckets', () => {
    const meals = [
      { id: 'planned-done', date: '2026-12-18', categoryId: 'lunch', categoryName: 'Almoço', occurrence: 1, status: 'completed', items: [], actualItems: [{ recipeName: 'Sopa', servings: 2, ingredientSnapshot: [] }], createdAt: '', updatedAt: '' },
      { id: 'planned-pending', date: '2026-12-18', categoryId: 'dinner', categoryName: 'Jantar', occurrence: 1, status: 'planned', items: [], createdAt: '', updatedAt: '' },
      { id: 'spontaneous', date: '2026-12-18', categoryId: 'lunch', categoryName: 'Almoço', occurrence: 2, origin: 'unplanned', status: 'completed', items: [], actualItems: [{ recipeName: 'Lanche', servings: 1, ingredientSnapshot: [] }], createdAt: '', updatedAt: '' }
    ] as MealPlan[]
    const stats = summarize(meals, '2026-12-18', '2026-12-18')
    expect(stats).toMatchObject({ planned: 2, completed: 1, unplanned: 1, pending: 1, servings: 3 })
    expect(stats.buckets[0]).toMatchObject({ planned: 2, completed: 1, unplanned: 1 })
  })
})
