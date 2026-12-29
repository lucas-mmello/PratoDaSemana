import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { PratoDatabase } from '@backend/database/db'
import { DefaultIngredientCatalogSeeder } from '@backend/database/seeders/DefaultIngredientCatalogSeeder'
import type { IngredientCatalogBatch } from '@backend/data/ingredientCatalogVersions'

const names: string[] = []
function database() {
  const name = `catalog-test-${crypto.randomUUID()}`
  names.push(name)
  return new PratoDatabase(name)
}
const batches: IngredientCatalogBatch[] = [
  { version: 1, entries: [['a', 'Arroz', 'Grãos', 1], ['b', 'Feijão', 'Grãos', 2]] },
  { version: 2, entries: [['c', 'Café', 'Bebidas', 3], ['d', 'Leite', 'Laticínios', 4]] },
  { version: 3, entries: [['e', 'Banana', 'Frutas', 5]] }
]
afterEach(async () => { for (const name of names.splice(0)) await Dexie.delete(name) })

describe('incremental ingredient catalog', () => {
  it('adds only new identities across skipped versions and preserves user changes and deletions', async () => {
    const db = database()
    await new DefaultIngredientCatalogSeeder(batches.slice(0, 1)).run(db)
    await db.ingredients.delete('b')
    await db.ingredients.update('a', { name: 'Arroz de casa', normalizedName: 'arroz de casa', aliases: ['Meu arroz'], normalizedAliases: ['meu arroz'] })
    const custom = { id: 'custom', name: 'CAFÉ', normalizedName: 'cafe', normalizedBrand: '', aliases: [], normalizedAliases: [], createdAt: 'original', updatedAt: 'original' }
    await db.ingredients.add(custom)
    await db.ingredients.add({ ...custom, id: 'brand', name: 'Leite', normalizedName: 'leite', brand: 'Marca A', normalizedBrand: 'marca a' })

    const updater = new DefaultIngredientCatalogSeeder(batches)
    await updater.run(db)
    expect(await db.ingredients.get('a')).toMatchObject({ name: 'Arroz de casa', aliases: ['Meu arroz'] })
    expect(await db.ingredients.get('b')).toBeUndefined()
    expect(await db.ingredients.get('c')).toBeUndefined()
    expect(await db.ingredients.get('custom')).toEqual(custom)
    expect(await db.ingredients.get('d')).toMatchObject({ name: 'Leite', normalizedBrand: '' })
    expect(await db.ingredients.get('brand')).toMatchObject({ brand: 'Marca A' })
    expect(await db.ingredients.get('e')).toMatchObject({ name: 'Banana' })
    expect(await db.preferences.get('defaultIngredientCatalogVersion')).toMatchObject({ value: 3 })
    await db.ingredients.delete('e')
    await updater.run(db)
    expect(await db.ingredients.get('e')).toBeUndefined()
    db.close()
  })

  it('does not downgrade a newer catalog or accept duplicate published entries', async () => {
    const db = database()
    await db.preferences.put({ key: 'defaultIngredientCatalogVersion', value: 8, updatedAt: 'original' })
    await new DefaultIngredientCatalogSeeder(batches).run(db)
    expect(await db.ingredients.count()).toBe(0)
    expect(await db.preferences.get('defaultIngredientCatalogVersion')).toMatchObject({ value: 8 })
    await expect(new DefaultIngredientCatalogSeeder([...batches, { version: 4, entries: [['z', 'CAFE', 'Bebidas', 6]] }]).run(db)).rejects.toThrow('duplicado')
    db.close()
  })

  it('preserves existing regional synonyms without creating a second ingredient', async () => {
    const db = database()
    await db.ingredients.add({
      id: 'custom', name: 'Mandioquinha', normalizedName: 'mandioquinha', normalizedBrand: '',
      aliases: [], normalizedAliases: [], createdAt: 'original', updatedAt: 'original'
    })
    await new DefaultIngredientCatalogSeeder([
      { version: 1, entries: [['regional', 'Batata-baroa', 'Raízes', null, ['Mandioquinha']]] }
    ]).run(db)
    expect(await db.ingredients.count()).toBe(1)
    expect(await db.ingredients.get('regional')).toBeUndefined()
    expect(await db.preferences.get('defaultIngredientCatalogVersion')).toMatchObject({ value: 1 })
    db.close()
  })

  it('rolls back additions and version together when a write fails', async () => {
    const db = database()
    await db.open()
    const hook = () => { throw new Error('write failed') }
    db.preferences.hook('creating', hook)
    await expect(new DefaultIngredientCatalogSeeder(batches).run(db)).rejects.toThrow('write failed')
    expect(await db.ingredients.count()).toBe(0)
    expect(await db.preferences.get('defaultIngredientCatalogVersion')).toBeUndefined()
    db.close()
  })
})
