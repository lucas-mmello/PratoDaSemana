import type { RecipeIngredient } from './RecipeIngredient'
import type { Id } from './types'

export interface PlannedRecipe { recipeId: Id; recipeName: string; servings: number; ingredientSnapshot: RecipeIngredient[] }
