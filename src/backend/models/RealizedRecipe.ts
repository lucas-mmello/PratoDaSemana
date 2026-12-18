import type { RecipeIngredient } from './RecipeIngredient'
import type { Id } from './types'

export interface RealizedRecipe { recipeId?: Id; recipeName: string; servings: number; ingredientSnapshot: RecipeIngredient[] }
