// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
const api = vi.hoisted(() => ({ pantryList: vi.fn(), pantryAdd: vi.fn(), pantryRemove: vi.fn(), lists: vi.fn(), items: vi.fn(), create: vi.fn(), add: vi.fn(), update: vi.fn(), remove: vi.fn(), archive: vi.fn() }))
vi.mock('@backend/services/pantry/pantryService', () => ({ pantryService: { list: api.pantryList, add: api.pantryAdd, remove: api.pantryRemove } }))
vi.mock('@backend/services/shopping/shoppingService', () => ({ shoppingService: { lists: api.lists, items: api.items, createList: api.create, addItem: api.add, updateItem: api.update, deleteItem: api.remove, archiveList: api.archive } }))
vi.mock('@backend/services/ingredients/ingredientService', () => ({ ingredientService: { list: async () => [] } }))
import { PantryPage } from '@frontend/features/pantry/PantryPage'
import { ShoppingPage } from '@frontend/features/shopping/ShoppingPage'

describe('pantry and shopping screens', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks() })
  it('submits a pantry entry through the service', async () => {
    api.pantryList.mockResolvedValue([]); api.pantryAdd.mockResolvedValue({});
    render(<PantryPage />); fireEvent.change(await screen.findByPlaceholderText('Ex.: Farinha de trigo'), { target: { value: 'Farinha' } })
    fireEvent.change(screen.getByLabelText('Quantidade'), { target: { value: '2' } }); fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))
    await waitFor(() => expect(api.pantryAdd).toHaveBeenCalledWith(expect.objectContaining({ ingredientName: 'Farinha', quantity: 2, unit: 'g' })))
  })
  it('creates and selects a shopping list', async () => {
    api.lists.mockResolvedValue([]); api.create.mockResolvedValue({ id: 'list-1', name: 'Semana', status: 'active' }); api.items.mockResolvedValue([])
    render(<ShoppingPage />); fireEvent.change(await screen.findByLabelText('Nome de nova lista'), { target: { value: 'Semana' } }); fireEvent.click(screen.getByRole('button', { name: 'Criar lista' }))
    await waitFor(() => expect(api.create).toHaveBeenCalledWith('Semana'))
  })
})
