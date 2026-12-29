// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
const api = vi.hoisted(() => ({ lists: vi.fn(), items: vi.fn(), preview: vi.fn(), apply: vi.fn() }))
vi.mock('@backend/services/shopping/shoppingService', () => ({ shoppingService: { lists: api.lists, items: api.items } }))
vi.mock('@backend/services/shopping/shoppingGenerationService', () => ({ shoppingGenerationService: { preview: api.preview, apply: api.apply } }))
vi.mock('@backend/services/ingredients/ingredientService', () => ({ ingredientService: { list: async () => [] } }))
import { ShoppingPage } from '@frontend/features/shopping/ShoppingPage'

describe('shopping generation review', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks() })
  it('requires a choice for protected items before applying the preview', async () => {
    api.lists.mockResolvedValue([{ id: 'list', name: 'Semana', status: 'active' }]); api.items.mockResolvedValue([])
    api.preview.mockResolvedValue({ requirements: [], conflicts: [{ item: { id: 'item', ingredientName: 'Arroz', quantity: 100, unit: 'g' }, proposed: { quantity: 200, unit: 'g' } }] })
    api.apply.mockResolvedValue(undefined)
    render(<ShoppingPage />)
    await screen.findByRole('option', { name: 'Semana' })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar itens' }))
    const confirm = await screen.findByRole('button', { name: 'Confirmar atualização' })
    expect(confirm.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByLabelText('Manter atual')); fireEvent.click(confirm)
    await waitFor(() => expect(api.apply).toHaveBeenCalledWith('list', expect.any(String), expect.any(String), { item: 'keep' }))
  })
})
