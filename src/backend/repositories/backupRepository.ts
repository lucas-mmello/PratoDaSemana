import { db, type PratoDatabase } from '@backend/database/db'
import { BACKUP_TABLES, emptyBackupTables, type BackupRepositoryContract, type BackupTables } from '@backend/services/backup/backupTypes'

export class DexieBackupRepository implements BackupRepositoryContract {
  constructor(private readonly database: PratoDatabase = db) {}
  async read(): Promise<BackupTables> {
    return this.database.transaction('r', this.database.tables, async () => {
      const result = emptyBackupTables()
      for (const name of BACKUP_TABLES) Object.assign(result, { [name]: await this.database.table(name).toArray() })
      return result
    })
  }
  async write(tables: BackupTables, replace: boolean): Promise<void> {
    await this.database.transaction('rw', this.database.tables, async () => {
      if (replace) for (const name of BACKUP_TABLES) await this.database.table(name).clear()
      for (const name of BACKUP_TABLES) if (tables[name].length) await this.database.table(name).bulkPut(tables[name])
    })
  }
}
export const backupRepository: BackupRepositoryContract = new DexieBackupRepository()
