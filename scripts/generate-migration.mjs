import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildMigrationSource,
  getNextMigrationVersion,
  getUniqueMigrationTimestamp,
  registerMigrationInIndex,
  slugifyMigrationName
} from './migration-generator-core.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const migrationsDirectory = path.join(root, 'src', 'backend', 'database', 'migrations')
const registryPath = path.join(migrationsDirectory, 'index.ts')
const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const tableName = args[0]?.trim()
const rawName = args.slice(1).join(' ')
const slug = slugifyMigrationName(rawName)

if (!tableName || !/^[A-Za-z][A-Za-z0-9]*$/.test(tableName)) {
  console.error('Uso: npm run migration:make -- nomeDaTabela descricao_da_mudanca')
  process.exit(1)
}

const files = (await readdir(migrationsDirectory)).filter((file) => /^\d{14}_.+\.ts$/.test(file)).sort()
const registeredMigrations = await Promise.all(files.map(async (file) => readFile(path.join(migrationsDirectory, file), 'utf8')))
const nextVersion = getNextMigrationVersion(registeredMigrations)
const timestamp = getUniqueMigrationTimestamp(files, new Date())
const titleName = slug.split('_').map((part) => part[0].toUpperCase() + part.slice(1)).join('')
const exportName = `migration${timestamp}${tableName[0].toUpperCase()}${tableName.slice(1)}${titleName}`
const fileName = `${timestamp}_${tableName}_${slug}.ts`
const filePath = path.join(migrationsDirectory, fileName)
const migrationSource = buildMigrationSource({ version: nextVersion, timestamp, tableName, exportName })

const registry = await readFile(registryPath, 'utf8')
const updatedRegistry = registerMigrationInIndex(registry, exportName, fileName)
await writeFile(filePath, migrationSource, { flag: 'wx' })
await writeFile(registryPath, updatedRegistry, 'utf8')

console.log(`Criada ${path.relative(root, filePath)} para ${tableName} (Dexie v${nextVersion}).`)
console.log('Registrada em src/backend/database/migrations/index.ts.')
console.log('Preencha apenas o schema dessa tabela e implemente seu upgrade antes de executar o app.')
