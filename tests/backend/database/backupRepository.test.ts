import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { PratoDatabase } from '@backend/database/db'
import { DexieBackupRepository } from '@backend/repositories/backupRepository'
import { emptyBackupTables } from '@backend/services/backup/backupTypes'

const databases: PratoDatabase[] = []
afterEach(async () => { for (const database of databases.splice(0)) await database.delete() })

describe('backup repository', () => {
  it('rolls back a replacement when a unique index rejects a record', async () => {
    const database = new PratoDatabase(`backup-test-${crypto.randomUUID()}`); databases.push(database)
    await database.open()
    const repository = new DexieBackupRepository(database)
    const original = emptyBackupTables()
    original.recipes.push({ id: 'original', name: 'Sopa', servings: 2, ingredients: [], steps: [], favorite: false, createdAt: '2026-01-01', updatedAt: '2026-01-01' })
    await repository.write(original, true)
    const invalid = emptyBackupTables()
    const ingredient = { name: 'Arroz', normalizedName: 'arroz', normalizedBrand: '', aliases: [], normalizedAliases: [], createdAt: '2026-01-01', updatedAt: '2026-01-01' }
    invalid.ingredients = [{ ...ingredient, id: 'one' }, { ...ingredient, id: 'two' }]
    await expect(repository.write(invalid, true)).rejects.toBeTruthy()
    expect((await repository.read()).recipes).toEqual(original.recipes)
    expect((await repository.read()).ingredients).toEqual([])
  })
})
