import { DEFAULT_MEAL_CATEGORIES } from '@backend/services/meal-planning/defaultCategories'
import type { Seeder } from './Seeder'
import type { PratoDatabase } from '../db'

export class DefaultMealCategoriesSeeder implements Seeder {
  async run(database: PratoDatabase): Promise<void> {
    const defaults = DEFAULT_MEAL_CATEGORIES
    const timestamp = new Date().toISOString()
    await database.transaction('rw', database.mealCategories, async () => {
      for (const category of defaults) {
        if (await database.mealCategories.get(category.id)) continue
        const duplicateName = await database.mealCategories.where('normalizedName').equals(category.normalizedName).first()
        if (duplicateName) continue
        await database.mealCategories.add({ ...category, createdAt: timestamp, updatedAt: timestamp })
      }
    })
  }
}
