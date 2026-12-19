// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
const api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), categories: vi.fn() }))
vi.mock('@backend/services/settings/preferenceService', () => ({ preferenceService: { getPlannedRecipeEditBehavior: api.get, setPlannedRecipeEditBehavior: api.save } }))
vi.mock('@backend/services/meal-planning/mealCategoryService', () => ({ mealCategoryService: { listActive: api.categories } }))
vi.mock('@frontend/features/settings/InstallAppSection', () => ({ InstallAppSection: () => null }))
vi.mock('@frontend/features/settings/BackupSection', () => ({ BackupSection: () => null }))
import { SettingsPage } from '@frontend/features/settings/SettingsPage'

afterEach(() => { cleanup(); vi.clearAllMocks() })
describe('preference confirmation', () => {
  it('saves only after confirmation and allows cancellation', async () => {
    api.get.mockResolvedValue('ask'); api.categories.mockResolvedValue([]); api.save.mockResolvedValue(undefined)
    render(<MemoryRouter><SettingsPage /></MemoryRouter>)
    const option = await screen.findByRole('radio', { name: /Atualizar automaticamente/ })
    fireEvent.click(option); expect(api.save).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect((screen.getByRole('radio', { name: /Perguntar sempre/ }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(option); fireEvent.click(screen.getByRole('button', { name: 'Salvar preferência' }))
    await waitFor(() => expect(api.save).toHaveBeenCalledWith('update-future'))
  })
})
