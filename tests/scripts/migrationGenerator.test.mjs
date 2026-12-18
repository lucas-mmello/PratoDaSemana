import { describe, expect, it } from 'vitest'
import {
  buildMigrationSource,
  formatMigrationTimestamp,
  getNextMigrationVersion,
  getUniqueMigrationTimestamp,
  registerMigrationInIndex,
  slugifyMigrationName
} from '../../scripts/migration-generator-core.mjs'

describe('migration generator', () => {
  it('normalizes the table action name and selects the next sequential Dexie version', () => {
    expect(slugifyMigrationName(' Add Expiry Index ')).toBe('add_expiry_index')
    expect(getNextMigrationVersion(['version: 1', 'version: 2', 'version: 5'])).toBe(6)
    expect(getNextMigrationVersion([])).toBe(1)
  })

  it('formats timestamps and avoids a filename collision within the same second', () => {
    const date = new Date(2026, 11, 18, 9, 4, 5)
    expect(formatMigrationTimestamp(date)).toBe('20261218090405')
    expect(getUniqueMigrationTimestamp(['20261218090405_recipes_old.ts'], date)).toBe('20261218090406')
  })

  it('generates a table-focused forward migration with an upgrade hook', () => {
    const source = buildMigrationSource({ version: 3, timestamp: '20261218090405', tableName: 'recipes', exportName: 'migrationRecipes' })
    expect(source).toContain("version: 3")
    expect(source).toContain("// recipes: 'primaryKey, indexA, [indexB+indexC]'")
    expect(source).toContain('async upgrade(transaction)')
    expect(source).toContain('forward-only')
  })

  it('registers the migration import and array entry exactly once', () => {
    const registry = "import type { MigrationDefinition } from './MigrationDefinition'\n\nexport const databaseMigrations: MigrationDefinition[] = [initialSchemaMigration]\n"
    const updated = registerMigrationInIndex(registry, 'migrationRecipes', '20261218090405_recipes_index.ts')
    expect(updated).toContain("import { migrationRecipes } from './20261218090405_recipes_index'\n")
    expect(updated).toContain('  migrationRecipes,\n]')
    expect(() => registerMigrationInIndex(updated, 'migrationRecipes', '20261218090405_recipes_index.ts')).toThrow('já está registrada')
  })
})
