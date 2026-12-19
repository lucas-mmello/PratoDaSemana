import { describe, expect, it, vi } from 'vitest'
import type { AppPreference, MealPlan, Recipe } from '@backend/models'
import type { PreferenceRepositoryContract } from '@backend/repositories/settings/preferenceRepository'
import { WhatsAppContactService, normalizeWhatsAppContact, whatsAppUrl } from '@backend/services/whatsapp/whatsAppContactService'
import { formatMealMenu, MealMenuMessageService } from '@backend/services/whatsapp/mealMenuMessageService'

class MemoryPreferences implements PreferenceRepositoryContract {
  records = new Map<string, AppPreference>()
  async get(key: string) { return this.records.get(key) }
  async save(record: AppPreference) { this.records.set(record.key, record); return record.key }
}

const contact = { id: 'contact-1', name: 'Ana', countryCode: '55', areaCode: '11', number: '99999-1234' }
const plan: MealPlan = {
  id: 'plan', date: '2026-12-18', categoryId: 'lunch', categoryName: 'Almoço', occurrence: 1,
  status: 'planned', createdAt: '', updatedAt: '',
  items: [{ recipeId: 'r1', recipeName: 'Arroz', servings: 2, ingredientSnapshot: [] }],
}
const recipe: Recipe = {
  id: 'r1', name: 'Arroz', servings: 2, favorite: false, createdAt: '', updatedAt: '',
  ingredients: [{ ingredientName: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', quantity: 1, unit: 'xícara' }],
  steps: [{ order: 1, instruction: 'Cozinhar.' }],
}

describe('WhatsApp contacts', () => {
  it('normalizes and encodes the international number and message', () => {
    expect(normalizeWhatsAppContact(contact).number).toBe('999991234')
    expect(whatsAppUrl(contact, 'Olá & bom dia')).toBe('https://wa.me/5511999991234?text=Ol%C3%A1%20%26%20bom%20dia')
    expect(() => normalizeWhatsAppContact({ ...contact, areaCode: '011' })).toThrow()
    expect(() => normalizeWhatsAppContact({ ...contact, number: 'abc' })).toThrow()
  })
  it('saves, edits and removes contacts without duplicate numbers', async () => {
    const service = new WhatsAppContactService(new MemoryPreferences(), () => 'contact-1')
    const saved = await service.save({ ...contact, id: undefined })
    expect(saved[0].number).toBe('999991234')
    await expect(service.save({ ...contact, id: undefined })).rejects.toThrow('já está cadastrado')
    expect((await service.save({ ...saved[0], name: 'Ana Maria' }))[0].name).toBe('Ana Maria')
    expect(await service.remove('contact-1')).toEqual([])
  })
})

describe('meal menu messages', () => {
  it('includes optional recipes once and excludes skipped and unplanned meals', () => {
    const text = formatMealMenu([plan, { ...plan, id: 'skip', status: 'skipped' }, { ...plan, id: 'extra', origin: 'unplanned' }], [recipe], true)
    expect(text).toContain('18/12/2026')
    expect(text.match(/• Arroz \(2 porções\)/g)).toHaveLength(1)
    expect(text).toContain('1 xícara Arroz')
    expect(text).toContain('1. Cozinhar.')
    expect(formatMealMenu([plan], [], false)).not.toContain('Modo de preparo')
  })
  it('handles missing recipes and empty periods', async () => {
    const findById = vi.fn().mockResolvedValue(undefined)
    const service = new MealMenuMessageService({ listRange: vi.fn().mockResolvedValue([plan]) }, { findById })
    expect(await service.prepare('2026-12-18', '2026-12-18', true)).toContain('indisponível')
    await service.prepare('2026-12-18', '2026-12-18', false)
    expect(findById).toHaveBeenCalledTimes(1)
    await expect(service.prepare('2026-12-19', '2026-12-18', false)).rejects.toThrow('período')
    expect(() => formatMealMenu([], [], false)).toThrow('Nenhuma refeição')
  })
})
