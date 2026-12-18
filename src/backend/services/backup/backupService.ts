import { backupRepository } from '@backend/repositories/backupRepository'
import { DatabaseSeeder } from '@backend/database/seeders/DatabaseSeeder'
import { db } from '@backend/database/db'
import { createBackupArchive, readBackupArchive } from './backupArchive'
import { BACKUP_TABLES, emptyBackupTables, recordKey, type BackupRecord, type BackupRepositoryContract, type BackupTable, type BackupTables } from './backupTypes'

export interface BackupConflict { table: BackupTable; key: string; local: BackupRecord; incoming: BackupRecord }
export interface BackupReview { tables: BackupTables; conflicts: BackupConflict[] }
export type BackupChoice = 'local' | 'incoming'
export function conflictKey(table: BackupTable, key: string) { return JSON.stringify([table, key]) }

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`
  return JSON.stringify(value) ?? 'null'
}
async function equal(table: BackupTable, left: BackupRecord, right: BackupRecord): Promise<boolean> {
  if (table !== 'recipeImages') return stable(left) === stable(right)
  const { blob: a, ...am } = left as BackupTables['recipeImages'][number]
  const { blob: b, ...bm } = right as BackupTables['recipeImages'][number]
  if (stable(am) !== stable(bm) || a.size !== b.size) return false
  const x = new Uint8Array(await a.arrayBuffer()); const y = new Uint8Array(await b.arrayBuffer())
  return x.every((byte, index) => byte === y[index])
}

function validateUnique(tables: BackupTables) {
  const constraints: [string, string[]][] = [
    ['ingredientes com a mesma marca', tables.ingredients.map((i) => JSON.stringify([i.normalizedName, i.normalizedBrand]))],
    ['categorias com o mesmo nome', tables.mealCategories.map((i) => i.normalizedName)],
    ['refeições na mesma data, categoria e ocorrência', tables.mealPlans.map((i) => JSON.stringify([i.date, i.categoryId, i.occurrence]))]
  ]
  for (const [label, keys] of constraints) if (new Set(keys).size !== keys.length) throw new Error(`Há ${label} com identificadores diferentes. A mesclagem foi interrompida para evitar duplicação. Revise os dados de origem ou use um backup completo para substituir a base.`)
}

export class BackupService {
  constructor(private readonly repository: BackupRepositoryContract) {}
  async export(): Promise<Blob> { return createBackupArchive(await this.repository.read()) }
  async review(file: Blob): Promise<BackupReview> {
    const tables = await readBackupArchive(file)
    return { tables, conflicts: await this.conflicts(tables, await this.repository.read()) }
  }
  private async conflicts(incoming: BackupTables, local: BackupTables): Promise<BackupConflict[]> {
    const conflicts: BackupConflict[] = []
    for (const table of BACKUP_TABLES) {
      const existing = new Map(local[table].map((record) => [recordKey(table, record), record]))
      for (const record of incoming[table]) {
        const key = recordKey(table, record); const current = existing.get(key)
        if (current && !(await equal(table, current, record))) conflicts.push({ table, key, local: current, incoming: record })
      }
    }
    return conflicts
  }
  async restore(tables: BackupTables, mode: 'replace' | 'merge', choices: Record<string, BackupChoice>): Promise<void> {
    if (mode === 'replace') { validateUnique(tables); await this.repository.write(tables, true); return }
    const local = await this.repository.read(); const conflicts = await this.conflicts(tables, local)
    if (conflicts.some(({ table, key }) => !choices[conflictKey(table, key)])) throw new Error('Revise os conflitos antes de mesclar.')
    const excluded = new Set(conflicts.filter(({ table, key }) => choices[conflictKey(table, key)] === 'local').map(({ table, key }) => conflictKey(table, key)))
    const additions = emptyBackupTables()
    for (const table of BACKUP_TABLES) Object.assign(additions, { [table]: tables[table].filter((record) => !excluded.has(conflictKey(table, recordKey(table, record)))) })
    const combined = emptyBackupTables()
    for (const table of BACKUP_TABLES) {
      const records = new Map(local[table].map((record) => [recordKey(table, record), record]))
      for (const record of additions[table]) records.set(recordKey(table, record), record)
      Object.assign(combined, { [table]: [...records.values()] })
    }
    validateUnique(combined)
    await this.repository.write(additions, false)
  }
}
export const backupService = new BackupService(backupRepository)

export async function resetLocalData(): Promise<void> {
  await backupRepository.write(emptyBackupTables(), true)
  await new DatabaseSeeder(db).run()
}
