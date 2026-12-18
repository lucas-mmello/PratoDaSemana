import { describe, expect, it } from 'vitest'
import { zipSync, strToU8 } from 'fflate'
import { createBackupArchive, readBackupArchive } from '@backend/services/backup/backupArchive'
import { BackupService, conflictKey } from '@backend/services/backup/backupService'
import { emptyBackupTables, type BackupTables } from '@backend/services/backup/backupTypes'

function data(): BackupTables {
  const tables = emptyBackupTables()
  tables.recipes.push({ id: 'recipe', name: 'Sopa', servings: 2, ingredients: [], steps: [], favorite: false, createdAt: '2026-01-01', updatedAt: '2026-01-01' })
  tables.recipeImages.push({ recipeId: 'recipe', blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' }), mimeType: 'image/webp', width: 10, height: 10, byteSize: 3, updatedAt: '2026-01-01' })
  return tables
}
describe('backup', () => {
  it('round trips records and image bytes in a versioned ZIP', async () => {
    const restored = await readBackupArchive(await createBackupArchive(data()))
    expect(restored.recipes[0].name).toBe('Sopa')
    expect([...new Uint8Array(await restored.recipeImages[0].blob.arrayBuffer())]).toEqual([1, 2, 3])
  })
  it('rejects unsupported versions and unexpected archive paths', async () => {
    const invalid = zipSync({ 'data.json': strToU8(JSON.stringify({ format: 'prato-da-semana', version: 99 })) })
    await expect(readBackupArchive(new Blob([invalid]))).rejects.toThrow('versão')
    const unsafe = zipSync({ '../file': strToU8('x') })
    await expect(readBackupArchive(new Blob([unsafe]))).rejects.toThrow('ZIP inválido')
  })
  it('requires a choice for conflicting records and preserves the selected local version', async () => {
    const local = data(); const incoming = data(); incoming.recipes[0].name = 'Sopa nova'
    let written: BackupTables | undefined
    const service = new BackupService({ read: async () => local, write: async (tables) => { written = tables } })
    const review = await service.review(await createBackupArchive(incoming))
    expect(review.conflicts.map((c) => c.table)).toEqual(['recipes'])
    await expect(service.restore(review.tables, 'merge', {})).rejects.toThrow('conflitos')
    await service.restore(review.tables, 'merge', { [conflictKey('recipes', 'recipe')]: 'local' })
    expect(written?.recipes).toHaveLength(0)
  })
})
