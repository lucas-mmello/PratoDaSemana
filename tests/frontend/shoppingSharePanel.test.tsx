// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ShoppingItem, ShoppingList } from '@backend/models'

const api = vi.hoisted(() => ({ list: vi.fn(), copy: vi.fn() }))
vi.mock('@backend/services/whatsapp/whatsAppContactService', () => ({
  whatsAppContactService: { list: api.list },
  whatsAppUrl: (_contact: unknown, text: string) => `https://wa.me/5511999991234?text=${encodeURIComponent(text)}`,
}))
import { ShoppingSharePanel } from '@frontend/features/shopping/ShoppingSharePanel'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks() })
describe('ShoppingSharePanel', () => {
  it('copies edited text and prepares a WhatsApp link for a saved contact', async () => {
    api.list.mockResolvedValue([{ id: 'c', name: 'Ana', countryCode: '55', areaCode: '11', number: '999991234' }])
    api.copy.mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: api.copy } })
    const list: ShoppingList = { id: 'l', name: 'Semana', status: 'active', createdAt: '', updatedAt: '' }
    const item: ShoppingItem = { id: 'i', listId: 'l', ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', checked: false, source: 'manual', sourceMealPlanIds: [], userEdited: false, updatedAt: '' }
    const { container } = render(<ShoppingSharePanel list={list} items={[item]} />)
    const details = container.querySelector('details')!
    details.open = true; fireEvent(details, new Event('toggle'))
    await screen.findByRole('option', { name: /Ana/ })
    fireEvent.change(screen.getByRole('textbox', { name: 'Texto da lista' }), { target: { value: 'Arroz e leite' } })
    fireEvent.click(screen.getByRole('button', { name: 'Copiar lista' }))
    expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Lista copiada para a área de transferência.')
    expect(api.copy).toHaveBeenCalledWith('Arroz e leite')
    expect(screen.getByRole('link', { name: 'Abrir no WhatsApp' }).getAttribute('href')).toContain('Arroz%20e%20leite')
  })
})
