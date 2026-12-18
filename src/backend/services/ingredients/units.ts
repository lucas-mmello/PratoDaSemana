import type { IngredientDimension, UnitCode } from '@backend/models'

export interface UnitDefinition {
  code: UnitCode
  label: string
  dimension: IngredientDimension
  canonicalUnit?: UnitCode
  factorToCanonical?: number
}

export const UNIT_DEFINITIONS: UnitDefinition[] = [
  { code: 'g', label: 'g', dimension: 'mass', canonicalUnit: 'g', factorToCanonical: 1 },
  { code: 'kg', label: 'kg', dimension: 'mass', canonicalUnit: 'g', factorToCanonical: 1000 },
  { code: 'ml', label: 'ml', dimension: 'volume', canonicalUnit: 'ml', factorToCanonical: 1 },
  { code: 'l', label: 'l', dimension: 'volume', canonicalUnit: 'ml', factorToCanonical: 1000 },
  { code: 'un', label: 'un.', dimension: 'count', canonicalUnit: 'un', factorToCanonical: 1 },
  { code: 'tbsp', label: 'colher de sopa', dimension: 'culinary-volume' },
  { code: 'tsp', label: 'colher de chá', dimension: 'culinary-volume' },
  { code: 'cup', label: 'xícara', dimension: 'culinary-volume' },
  { code: 'pinch', label: 'pitada', dimension: 'other' }
]

const unitsByCode = new Map(UNIT_DEFINITIONS.map((unit) => [unit.code, unit]))

export function canConvertUnits(from: UnitCode, to: UnitCode): boolean {
  if (from === to) return true
  const source = unitsByCode.get(from)
  const target = unitsByCode.get(to)
  return Boolean(
    source?.canonicalUnit &&
      target?.canonicalUnit &&
      source.canonicalUnit === target.canonicalUnit &&
      source.factorToCanonical &&
      target.factorToCanonical
  )
}

export function convertQuantity(quantity: number, from: UnitCode, to: UnitCode): number | undefined {
  if (!Number.isFinite(quantity) || !canConvertUnits(from, to)) return undefined
  if (from === to) return quantity
  const source = unitsByCode.get(from)
  const target = unitsByCode.get(to)
  if (!source?.factorToCanonical || !target?.factorToCanonical) return undefined
  return (quantity * source.factorToCanonical) / target.factorToCanonical
}

export function normalizeQuantity(quantity: number, unitCode: UnitCode): { quantity: number; unit: UnitCode } {
  const unit = unitsByCode.get(unitCode)
  if (!unit?.canonicalUnit || !unit.factorToCanonical) return { quantity, unit: unitCode }
  return { quantity: quantity * unit.factorToCanonical, unit: unit.canonicalUnit }
}
