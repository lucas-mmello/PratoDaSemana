import type { PratoDatabase } from '../db'
import type { Seeder } from './Seeder'
import { DefaultMealCategoriesSeeder } from './DefaultMealCategoriesSeeder'
import { DefaultPreferencesSeeder } from './DefaultPreferencesSeeder'

/** Runs after Dexie has completed the full schema upgrade. Every seeder is safe to rerun. */
export class DatabaseSeeder {
  constructor(
    private readonly database: PratoDatabase,
    private readonly seeders: Seeder[] = [new DefaultMealCategoriesSeeder(), new DefaultPreferencesSeeder()]
  ) {}

  async run(): Promise<void> {
    for (const seeder of this.seeders) await seeder.run(this.database)
  }
}
