import { Model } from './Model'

export interface AppPreferenceRecord { key: string; value: unknown; updatedAt: string }
export type AppPreference = AppPreferenceRecord
export class AppPreferenceModel extends Model<AppPreferenceRecord> implements AppPreferenceRecord {
  readonly key!: string; value: unknown; updatedAt!: string
  constructor(attributes: AppPreferenceRecord) {
    super(attributes)
    Object.assign(this, attributes)
  }
}
