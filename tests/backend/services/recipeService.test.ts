import { describe, expect, it, vi } from 'vitest'
import type { Recipe, RecipeImageRecord } from '@backend/models'
import { RecipeService, type RecipeDraft } from '@backend/services/recipes/recipeService'
import type { RecipeRepositoryContract } from '@backend/repositories/recipeRepository'

class InMemoryRecipeRepository implements RecipeRepositoryContract {
  readonly records = new Map<string, Recipe>()
  async listActive(): Promise<Recipe[]> { return [...this.records.values()].filter((recipe) => !recipe.archivedAt) }
  async findById(id: string): Promise<Recipe | undefined> { return this.records.get(id) }
  async save(recipe: Recipe): Promise<string> { this.records.set(recipe.id, recipe); return recipe.id }
  async saveWithImage(recipe: Recipe, _image: RecipeImageRecord | null | undefined): Promise<string> { return this.save(recipe) }
  async archive(id: string, archivedAt = new Date().toISOString()): Promise<number> {
    const recipe = this.records.get(id)
    if (!recipe) return 0
    this.records.set(id, { ...recipe, archivedAt, updatedAt: archivedAt })
    return 1
  }
}

const draft: RecipeDraft = {
  name: '  Sopa de abóbora ',
  servings: 3.8,
  ingredients: [{ ingredientName: ' Abóbora ', normalizedName: '', normalizedBrand: '', quantity: 500, unit: 'g' }],
  steps: [{ order: 12, instruction: '  Cozinhe.  ' }, { order: 13, instruction: ' ' }]
}

describe('RecipeService', () => {
  it('trims and normalizes recipe data before persisting it', async () => {
    const repository = new InMemoryRecipeRepository()
    const service = new RecipeService(repository)

    const recipe = await service.save(draft)

    expect(recipe.name).toBe('Sopa de abóbora')
    expect(recipe.servings).toBe(3)
    expect(recipe.ingredients[0]).toMatchObject({ ingredientName: 'Abóbora', normalizedName: 'abobora', quantity: 500 })
    expect(recipe.steps).toEqual([{ order: 1, instruction: 'Cozinhe.' }])
    expect(repository.records.get(recipe.id)).toEqual(recipe)
  })

  it('rejects invalid portion counts and ingredient quantities before saving', async () => {
    const repository = new InMemoryRecipeRepository()
    const save = vi.spyOn(repository, 'saveWithImage')
    const service = new RecipeService(repository)

    await expect(service.save({ ...draft, servings: 0 })).rejects.toThrow('ao menos 1 porção')
    await expect(service.save({ ...draft, ingredients: [{ ...draft.ingredients[0], quantity: 0 }] })).rejects.toThrow('quantidade válida')
    expect(save).not.toHaveBeenCalled()
  })

  it('preserves the favorite state on edit unless the draft changes it', async () => {
    const repository = new InMemoryRecipeRepository()
    const service = new RecipeService(repository)
    const created = await service.save({ ...draft, favorite: true })

    const updated = await service.save({ ...draft, id: created.id, name: 'Sopa cremosa' })

    expect(updated.favorite).toBe(true)
    expect(updated.createdAt).toBe(created.createdAt)
  })
})
