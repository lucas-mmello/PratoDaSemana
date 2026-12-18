import { DEFAULT_PREFERENCES } from '@backend/services/settings/defaultPreferences'
import type { Seeder } from './Seeder'
import type { PratoDatabase } from '../db'

export class DefaultPreferencesSeeder implements Seeder {
  async run(database: PratoDatabase): Promise<void> {
    const key = 'plannedRecipeEditBehavior'
    await database.transaction('rw', database.preferences, async () => {
      const existing = await database.preferences.get(key)
      if (existing) return
      await database.preferences.add({ key, value: DEFAULT_PREFERENCES.plannedRecipeEditBehavior, updatedAt: new Date().toISOString() })
    })
  }
}
