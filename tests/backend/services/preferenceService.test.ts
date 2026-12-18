import { describe, expect, it } from 'vitest'
import type { AppPreference } from '@backend/models'
import { PreferenceService } from '@backend/services/settings/preferenceService'
import type { PreferenceRepositoryContract } from '@backend/repositories/settings/preferenceRepository'

class InMemoryPreferenceRepository implements PreferenceRepositoryContract {
  readonly records = new Map<string, AppPreference>()
  async get(key: string): Promise<AppPreference | undefined> { return this.records.get(key) }
  async save(preference: AppPreference): Promise<string> { this.records.set(preference.key, preference); return preference.key }
}

describe('PreferenceService', () => {
  it('uses the default for missing or unsupported preference values', async () => {
    const repository = new InMemoryPreferenceRepository()
    const service = new PreferenceService(repository)
    expect(await service.getPlannedRecipeEditBehavior()).toBe('ask')

    repository.records.set('plannedRecipeEditBehavior', { key: 'plannedRecipeEditBehavior', value: 'unknown-value', updatedAt: '' })
    expect(await service.getPlannedRecipeEditBehavior()).toBe('ask')
  })

  it('persists one of the supported planned-recipe edit behaviors', async () => {
    const repository = new InMemoryPreferenceRepository()
    const service = new PreferenceService(repository)
    await service.setPlannedRecipeEditBehavior('keep-snapshot')
    expect(await service.getPlannedRecipeEditBehavior()).toBe('keep-snapshot')
  })
})
