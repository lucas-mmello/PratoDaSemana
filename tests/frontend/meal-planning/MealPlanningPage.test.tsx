// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const services = vi.hoisted(() => ({
  categories: vi.fn(), recipes: vi.fn(), listRange: vi.fn(), addOccurrence: vi.fn(), recordUnplannedMeal: vi.fn(), addRecipe: vi.fn(), removeRecipe: vi.fn(), markCompleted: vi.fn(), markSkipped: vi.fn(), updateActualRecipe: vi.fn()
}))
vi.mock('@backend/services/meal-planning/mealCategoryService', () => ({ mealCategoryService: { listActive: services.categories } }))
vi.mock('@backend/services/meal-planning/mealPlanService', () => ({ mealPlanService: {
  listRange: services.listRange, addOccurrence: services.addOccurrence, recordUnplannedMeal: services.recordUnplannedMeal, addRecipe: services.addRecipe,
  removeRecipe: services.removeRecipe, markCompleted: services.markCompleted, markSkipped: services.markSkipped, updateActualRecipe: services.updateActualRecipe
} }))
vi.mock('@backend/controllers/RecipeController', () => ({ recipeController: { list: services.recipes } }))

import { MealPlanningPage } from '@frontend/features/meal-planning/MealPlanningPage'

const category = { id: 'lunch', name: 'Almoço', normalizedName: 'almoco', iconKey: 'soup' as const, sortOrder: 10, isDefault: true, createdAt: '', updatedAt: '' }
const recipe = { id: 'recipe-1', name: 'Arroz', servings: 2, ingredients: [], steps: [], favorite: false, createdAt: '', updatedAt: '' }

describe('MealPlanningPage', () => {
  beforeEach(() => {
    services.categories.mockResolvedValue([category])
    services.recipes.mockResolvedValue([recipe])
    services.listRange.mockResolvedValue([])
    services.addOccurrence.mockResolvedValue(undefined)
    services.recordUnplannedMeal.mockResolvedValue(undefined)
    services.addRecipe.mockResolvedValue(undefined)
    services.removeRecipe.mockResolvedValue(undefined)
    services.markCompleted.mockResolvedValue(undefined)
    services.markSkipped.mockResolvedValue(undefined)
    services.updateActualRecipe.mockResolvedValue(undefined)
  })
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('shows a seven-day view and creates a meal occurrence for the selected day', async () => {
    render(<MemoryRouter><MealPlanningPage /></MemoryRouter>)
    expect(await screen.findAllByText('Nenhuma refeição planejada para este dia.')).toHaveLength(7)
    fireEvent.click(screen.getAllByRole('button', { name: 'Planejar refeição' })[0])
    fireEvent.change(screen.getByLabelText('Categoria'), { target: { value: 'lunch' } })
    fireEvent.change(screen.getByLabelText('Nome opcional'), { target: { value: 'Almoço em família' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar refeição' }))

    await waitFor(() => expect(services.addOccurrence).toHaveBeenCalledTimes(1))
    expect(services.addOccurrence.mock.calls[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(services.addOccurrence.mock.calls[0][1]).toBe('lunch')
    expect(services.addOccurrence.mock.calls[0][2]).toBe('Almoço em família')
  })

  it('records a meal outside the plan using a saved recipe', async () => {
    render(<MemoryRouter><MealPlanningPage /></MemoryRouter>)
    await screen.findAllByText('Nenhuma refeição planejada para este dia.')
    fireEvent.click(screen.getAllByRole('button', { name: 'Registrar realizada' })[0])
    fireEvent.change(screen.getByLabelText('Receita cadastrada (opcional)'), { target: { value: recipe.id } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar no histórico' }))
    await waitFor(() => expect(services.recordUnplannedMeal).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), 'lunch', recipe.id, recipe.name, recipe.servings))
  })

  it('offers contextual recipe creation when the catalog is empty', async () => {
    services.recipes.mockResolvedValue([])
    const today = new Date()
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    services.listRange.mockResolvedValue([{
      id: 'plan-1', date, categoryId: category.id, categoryName: category.name, occurrence: 1, status: 'planned', items: []
    }])
    render(<MemoryRouter><MealPlanningPage /></MemoryRouter>)
    expect(await screen.findByText(/Seu catálogo de receitas está vazio/)).toBeTruthy()
    const links = screen.getAllByRole('link', { name: 'Criar receita' })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/receitas/nova', '/receitas/nova?planId=plan-1'])
  })

  it('lets the user adjust actual portions and consumed ingredient quantities', async () => {
    const monday = new Date()
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    const date = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
    services.listRange.mockResolvedValue([{
      id: 'plan-1', date, categoryId: category.id, categoryName: category.name, occurrence: 1, status: 'completed',
      items: [{ recipeId: recipe.id, recipeName: recipe.name, servings: 2, ingredientSnapshot: [{ ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 100, unit: 'g' }] }],
      actualItems: [{ recipeId: recipe.id, recipeName: recipe.name, servings: 2, ingredientSnapshot: [{ ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 100, unit: 'g' }] }],
      completedAt: '', createdAt: '', updatedAt: ''
    }])
    const { container } = render(<MemoryRouter><MealPlanningPage /></MemoryRouter>)
    await screen.findByText(/Ajuste as porções e quantidades realmente consumidas/)
    const form = container.querySelector('.meal-actual-form')!
    fireEvent.change(form.querySelector('[name="servings"]')!, { target: { value: '1' } })
    fireEvent.change(form.querySelector('[name="ingredient-0"]')!, { target: { value: '35' } })
    fireEvent.submit(form)

    await waitFor(() => expect(services.updateActualRecipe).toHaveBeenCalledWith('plan-1', 0, expect.objectContaining({
      servings: 1,
      ingredientSnapshot: [expect.objectContaining({ ingredientName: 'Arroz', quantity: 35 })]
    })))
  })
})
