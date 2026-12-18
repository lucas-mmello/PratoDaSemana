import type { PratoDatabase } from '../db'

export interface Seeder { run(database: PratoDatabase): Promise<void> }
