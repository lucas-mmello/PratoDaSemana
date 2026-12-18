import { describe, expect, it } from 'vitest'
import { canConvertUnits, convertQuantity, normalizeQuantity } from '@backend/services/ingredients/units'

describe('ingredient unit conversion', () => {
  it('converts only compatible measured units', () => {
    expect(canConvertUnits('kg', 'g')).toBe(true)
    expect(canConvertUnits('l', 'ml')).toBe(true)
    expect(canConvertUnits('kg', 'ml')).toBe(false)
    expect(canConvertUnits('cup', 'ml')).toBe(false)
  })

  it('converts to a requested unit and leaves culinary units unnormalized', () => {
    expect(convertQuantity(1.25, 'kg', 'g')).toBe(1250)
    expect(convertQuantity(Number.NaN, 'kg', 'g')).toBeUndefined()
    expect(normalizeQuantity(2, 'l')).toEqual({ quantity: 2000, unit: 'ml' })
    expect(normalizeQuantity(3, 'cup')).toEqual({ quantity: 3, unit: 'cup' })
  })
})
