import { zipSync, unzipSync, strToU8, strFromU8, type Zippable } from 'fflate'
import { BACKUP_TABLES, emptyBackupTables, recordKey, type BackupTables } from './backupTypes'

const VERSION = 1
const MAX_BYTES = 512 * 1024 * 1024
type ImageMetadata = Omit<BackupTables['recipeImages'][number], 'blob'> & { path: string }
type Manifest = { format: 'prato-da-semana'; version: number; exportedAt: string; tables: Omit<BackupTables, 'recipeImages'>; images: ImageMetadata[] }
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const string = (value: unknown): value is string => typeof value === 'string' && value.length > 0
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const ingredient = (value: unknown): boolean => object(value) && string(value.ingredientName) && typeof value.normalizedName === 'string' && typeof value.normalizedBrand === 'string' && (value.quantity === undefined || (number(value.quantity) && value.quantity >= 0))
const recipeItem = (value: unknown): boolean => object(value) && string(value.recipeName) && number(value.servings) && value.servings > 0 && Array.isArray(value.ingredientSnapshot) && value.ingredientSnapshot.every(ingredient)

function validRecord(table: string, value: unknown): boolean {
  if (!object(value)) return false
  if (table === 'preferences') return string(value.key) && 'value' in value && string(value.updatedAt)
  if (table === 'recipeImages') return string(value.recipeId)
  if (!string(value.id)) return false
  switch (table) {
    case 'ingredients': return string(value.name) && string(value.normalizedName) && typeof value.normalizedBrand === 'string' && Array.isArray(value.aliases) && value.aliases.every((a) => typeof a === 'string') && Array.isArray(value.normalizedAliases) && value.normalizedAliases.every((a) => typeof a === 'string')
    case 'recipes': return string(value.name) && number(value.servings) && value.servings > 0 && Array.isArray(value.ingredients) && value.ingredients.every(ingredient) && Array.isArray(value.steps) && value.steps.every((s) => object(s) && string(s.instruction) && number(s.order)) && typeof value.favorite === 'boolean'
    case 'mealCategories': return string(value.name) && string(value.normalizedName) && ['coffee','soup','apple','moon','salad','carrot','cookie','utensils'].includes(String(value.iconKey)) && number(value.sortOrder) && typeof value.isDefault === 'boolean'
    case 'mealPlans': return string(value.date) && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && string(value.categoryId) && string(value.categoryName) && number(value.occurrence) && ['planned','completed','skipped'].includes(String(value.status)) && Array.isArray(value.items) && value.items.every((i) => recipeItem(i) && object(i) && string(i.recipeId)) && (value.actualItems === undefined || (Array.isArray(value.actualItems) && value.actualItems.every(recipeItem)))
    case 'pantryItems': return ingredient(value) && number(value.quantity) && value.quantity >= 0 && string(value.unit)
    case 'shoppingLists': return string(value.name) && ['active','archived'].includes(String(value.status))
    case 'shoppingItems': return ingredient(value) && string(value.listId) && typeof value.checked === 'boolean' && typeof value.userEdited === 'boolean' && ['manual','planner'].includes(String(value.source)) && Array.isArray(value.sourceMealPlanIds) && value.sourceMealPlanIds.every(string)
    default: return false
  }
}

export async function createBackupArchive(tables: BackupTables): Promise<Blob> {
  const files: Zippable = {}; const images: ImageMetadata[] = []
  for (const [index, image] of tables.recipeImages.entries()) {
    const { blob, ...metadata } = image; const path = `images/${index}.bin`
    images.push({ ...metadata, path }); files[path] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }]
  }
  const { recipeImages: _images, ...data } = tables
  const manifest: Manifest = { format: 'prato-da-semana', version: VERSION, exportedAt: new Date().toISOString(), tables: data, images }
  files['data.json'] = strToU8(JSON.stringify(manifest))
  return new Blob([zipSync(files, { level: 6 })], { type: 'application/zip' })
}

export async function readBackupArchive(file: Blob): Promise<BackupTables> {
  if (file.size > MAX_BYTES) throw new Error('O arquivo excede o limite de 512 MiB.')
  const names = new Set<string>(); let total = 0
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (entry) => {
      if (entry.name !== 'data.json' && !/^images\/\d+\.bin$/.test(entry.name)) throw new Error('Arquivo inesperado no ZIP.')
      if (names.has(entry.name) || names.size >= 20000 || (total += entry.originalSize) > MAX_BYTES) throw new Error('Backup excede os limites de segurança.')
      names.add(entry.name); return true
    } })
  } catch { throw new Error('ZIP inválido ou acima dos limites de segurança.') }
  if (!files['data.json']) throw new Error('O backup não contém data.json.')
  let manifest: unknown
  try { manifest = JSON.parse(strFromU8(files['data.json'])) } catch { throw new Error('Os dados do backup são inválidos.') }
  if (!object(manifest) || manifest.format !== 'prato-da-semana' || manifest.version !== VERSION || !object(manifest.tables) || !Array.isArray(manifest.images)) throw new Error('Formato ou versão de backup não suportados.')
  const result = emptyBackupTables()
  for (const table of BACKUP_TABLES) {
    if (table === 'recipeImages') continue
    const records = manifest.tables[table]
    if (!Array.isArray(records) || !records.every((record) => validRecord(table, record))) throw new Error(`Dados inválidos em ${table}.`)
    Object.assign(result, { [table]: records })
  }
  for (const image of manifest.images) {
    if (!object(image) || !string(image.recipeId) || !string(image.path) || !/^images\/\d+\.bin$/.test(image.path) || !files[image.path] || !['image/webp','image/png','image/jpeg'].includes(String(image.mimeType)) || !number(image.width) || image.width < 0 || !number(image.height) || image.height < 0 || !number(image.byteSize) || image.byteSize !== files[image.path].length || !string(image.updatedAt)) throw new Error('Imagem inválida no backup.')
    const { path, ...metadata } = image
    result.recipeImages.push({ ...metadata, blob: new Blob([files[path as string].slice().buffer as ArrayBuffer], { type: String(image.mimeType) }) } as BackupTables['recipeImages'][number])
  }
  for (const table of BACKUP_TABLES) {
    const keys = result[table].map((record) => recordKey(table, record))
    if (new Set(keys).size !== keys.length) throw new Error(`Chaves duplicadas em ${table}.`)
  }
  return result
}
