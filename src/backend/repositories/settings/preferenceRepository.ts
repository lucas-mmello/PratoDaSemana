import { db } from '@backend/database/db'
import { DexieRepository } from '@backend/repositories/Repository'
import type { AppPreference } from '@backend/models'

export interface PreferenceRepositoryContract {
  get(key: string): Promise<AppPreference | undefined>
  save(preference: AppPreference): Promise<string>
}

export class DexiePreferenceRepository extends DexieRepository<AppPreference, string, 'key'> implements PreferenceRepositoryContract {
  constructor() { super(db.preferences) }
  get(key: string): Promise<AppPreference | undefined> { return this.findById(key) }
}

export const preferenceRepository: PreferenceRepositoryContract = new DexiePreferenceRepository()
