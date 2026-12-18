import type { IndexableType, InsertType, Table } from 'dexie'

/** Minimal persistence contract shared by browser database implementations. */
export interface Repository<TEntity, TKey extends IndexableType> {
  findById(id: TKey): Promise<TEntity | undefined>
  save(entity: TEntity): Promise<TKey>
  delete(id: TKey): Promise<void>
}

/** Dexie adapter with reusable CRUD operations; feature repositories add only domain queries. */
export abstract class DexieRepository<TEntity extends object, TKey extends IndexableType, TKeyProp extends keyof TEntity> implements Repository<TEntity, TKey> {
  protected constructor(protected readonly table: Table<TEntity, TKey, InsertType<TEntity, TKeyProp>>) {}

  findById(id: TKey): Promise<TEntity | undefined> { return this.table.get(id) }
  save(entity: TEntity): Promise<TKey> { return this.table.put(entity as InsertType<TEntity, TKeyProp>) }
  async delete(id: TKey): Promise<void> { await this.table.delete(id) }
}
