import type { PlannedRecipeEditBehavior } from '@backend/models'

export const DEFAULT_PREFERENCES = {
  plannedRecipeEditBehavior: 'ask'
} satisfies Record<'plannedRecipeEditBehavior', PlannedRecipeEditBehavior>
