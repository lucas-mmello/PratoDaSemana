import { DEFAULT_PREFERENCES } from '@backend/services/settings/defaultPreferences'
import { preferenceRepository, type PreferenceRepositoryContract } from '@backend/repositories/settings/preferenceRepository'
import { AppPreferenceModel, type PlannedRecipeEditBehavior } from '@backend/models'

export class PreferenceService {
  constructor(private readonly repository: PreferenceRepositoryContract) {}

  async getPlannedRecipeEditBehavior(): Promise<PlannedRecipeEditBehavior> {
    const saved = await this.repository.get('plannedRecipeEditBehavior')
    if (saved?.value === 'ask' || saved?.value === 'update-future' || saved?.value === 'keep-snapshot') return saved.value
    return DEFAULT_PREFERENCES.plannedRecipeEditBehavior
  }

  async setPlannedRecipeEditBehavior(value: PlannedRecipeEditBehavior): Promise<void> {
    const preference = new AppPreferenceModel({
      key: 'plannedRecipeEditBehavior',
      value,
      updatedAt: new Date().toISOString()
    })
    await this.repository.save(preference.toRecord())
  }
}

export const preferenceService = new PreferenceService(preferenceRepository)
