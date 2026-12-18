/** Base behavior shared by persisted domain models. Persistence remains the repository's job. */
export abstract class Model<TRecord extends object> {
  protected constructor(attributes: TRecord) {
    Object.assign(this, attributes)
  }

  touch(at = new Date()): this {
    if ('updatedAt' in this) (this as { updatedAt: string }).updatedAt = at.toISOString()
    return this
  }

  toRecord(): TRecord {
    return { ...this } as unknown as TRecord
  }
}
