// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const service = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), addAlias: vi.fn() }))
vi.mock('@backend/services/ingredients/ingredientService', () => ({ ingredientService: service }))

import { IngredientCatalogPage } from '@frontend/features/ingredients/IngredientCatalogPage'

const ingredient = {
  id: 'ingredient-1', name: 'Farinha de trigo', normalizedName: 'farinha de trigo', brand: 'Marca A', normalizedBrand: 'marca a',
  aliases: ['farinha comum'], normalizedAliases: ['farinha comum'], category: 'grãos', createdAt: '', updatedAt: ''
}

describe('IngredientCatalogPage', () => {
  beforeEach(() => {
    service.list.mockResolvedValue([ingredient])
    service.create.mockResolvedValue(ingredient)
    service.addAlias.mockResolvedValue(ingredient)
  })
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('shows catalog records and submits a new ingredient with optional identity fields', async () => {
    const { container } = render(<IngredientCatalogPage />)
    expect(await screen.findByText('Farinha de trigo')).toBeTruthy()
    const form = container.querySelector('.ingredient-create-form')!
    const [name, brand, category, aliases] = Array.from(form.querySelectorAll('input'))
    fireEvent.change(name, { target: { value: 'Aveia' } })
    fireEvent.change(brand, { target: { value: 'Marca B' } })
    fireEvent.change(category, { target: { value: 'cereais' } })
    fireEvent.change(aliases, { target: { value: 'flocos de aveia, aveia em flocos' } })
    fireEvent.submit(form)

    await waitFor(() => expect(service.create).toHaveBeenCalledWith({
      name: 'Aveia', brand: 'Marca B', category: 'cereais', aliases: ['flocos de aveia', 'aveia em flocos']
    }))
  })

  it('submits an additional synonym for the selected catalog item', async () => {
    const { container } = render(<IngredientCatalogPage />)
    await screen.findByText('Farinha de trigo')
    const form = container.querySelector('.ingredient-alias-form')!
    fireEvent.change(form.querySelector('input')!, { target: { value: 'farinha branca' } })
    fireEvent.submit(form)

    await waitFor(() => expect(service.addAlias).toHaveBeenCalledWith('ingredient-1', 'farinha branca'))
  })
})
