// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const services = vi.hoisted(() => ({ list: vi.fn(), save: vi.fn(), remove: vi.fn(), prepare: vi.fn() }))
vi.mock('@backend/services/whatsapp/whatsAppContactService', () => ({
  whatsAppContactService: { list: services.list, save: services.save, remove: services.remove },
  whatsAppUrl: (contact: { number: string }, text: string) => `https://wa.me/${contact.number}?text=${encodeURIComponent(text)}`,
}))
vi.mock('@backend/services/whatsapp/mealMenuMessageService', () => ({ mealMenuMessageService: { prepare: services.prepare } }))
import { ShareMenuPage } from '@frontend/features/whatsapp/ShareMenuPage'

afterEach(() => { cleanup(); vi.resetAllMocks() })

describe('ShareMenuPage', () => {
  it('prepares an editable message and opens the selected conversation', async () => {
    services.list.mockResolvedValue([{ id: '1', name: 'Ana', countryCode: '55', areaCode: '11', number: '999991234' }])
    services.prepare.mockResolvedValue('Cardápio de hoje')
    render(<MemoryRouter><ShareMenuPage /></MemoryRouter>)
    await screen.findByRole('option', { name: /Ana/ })
    fireEvent.click(screen.getByRole('checkbox', { name: /Incluir ingredientes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Preparar prévia' }))
    const preview = await screen.findByRole('textbox', { name: 'Mensagem editável' })
    expect(services.prepare).toHaveBeenCalledWith(expect.any(String), expect.any(String), true)
    fireEvent.change(preview, { target: { value: 'Mensagem revisada' } })
    expect(screen.getByRole('link', { name: 'Abrir no WhatsApp' }).getAttribute('href')).toContain('Mensagem%20revisada')
    fireEvent.change(preview, { target: { value: '' } })
    expect(screen.queryByRole('link', { name: 'Abrir no WhatsApp' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Mensagem editável' })).toBeTruthy()
  })
})
