export function slugifyMigrationName(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'change'
}

export function getNextMigrationVersion(sources) {
  const versions = sources.flatMap((source) => [...source.matchAll(/version:\s*(\d+)/g)].map((match) => Number(match[1])))
  return Math.max(0, ...versions) + 1
}

export function formatMigrationTimestamp(date) {
  return [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
    String(date.getHours()).padStart(2, '0'), String(date.getMinutes()).padStart(2, '0'), String(date.getSeconds()).padStart(2, '0')
  ].join('')
}

export function getUniqueMigrationTimestamp(files, startingDate) {
  let date = new Date(startingDate)
  let timestamp = formatMigrationTimestamp(date)
  while (files.some((file) => file.startsWith(`${timestamp}_`))) {
    date = new Date(date.getTime() + 1000)
    timestamp = formatMigrationTimestamp(date)
  }
  return timestamp
}

export function buildMigrationSource({ version, timestamp, tableName, exportName }) {
  return `import type { MigrationDefinition } from './MigrationDefinition'\n\n/**\n * Up migration ${version} for table ${tableName}.\n * Include every index that this table should have after the change.\n * Use null only when intentionally deleting the table.\n * IndexedDB migrations are forward-only. Correct mistakes with another migration.\n */\nexport const ${exportName}: MigrationDefinition = {\n  timestamp: '${timestamp}',\n  version: ${version},\n  schemaChanges: {\n    // ${tableName}: 'primaryKey, indexA, [indexB+indexC]'\n  },\n  async upgrade(transaction) {\n    // TODO: migrate this table's data atomically inside this transaction.\n    void transaction\n  }\n}\n`
}

export function registerMigrationInIndex(registry, exportName, fileName) {
  const importLine = `import { ${exportName} } from './${fileName.replace(/\.ts$/, '')}'\n`
  if (registry.includes(importLine)) throw new Error(`A migration ${exportName} já está registrada.`)
  const exportPosition = registry.indexOf('export const databaseMigrations')
  const listStart = registry.indexOf('export const databaseMigrations: MigrationDefinition[] = [')
  const arrayOpen = registry.indexOf('= [', listStart)
  const arrayStart = arrayOpen + 3
  const arrayEnd = registry.indexOf(']', arrayStart)
  if (exportPosition < 0 || listStart < 0 || arrayOpen < 0 || arrayEnd < 0) {
    throw new Error('Não encontrei o registro databaseMigrations.')
  }
  let updated = `${registry.slice(0, exportPosition)}${importLine}${registry.slice(exportPosition)}`
  const updatedListStart = updated.indexOf('export const databaseMigrations: MigrationDefinition[] = [')
  const updatedArrayOpen = updated.indexOf('= [', updatedListStart)
  const updatedArrayStart = updatedArrayOpen + 3
  const updatedArrayEnd = updated.indexOf(']', updatedArrayStart)
  const currentEntries = updated.slice(updatedArrayStart, updatedArrayEnd).trim()
  const nextEntries = currentEntries
    ? `${currentEntries.replace(/,\s*$/, '')},\n  ${exportName},\n`
    : `\n  ${exportName},\n`
  updated = `${updated.slice(0, updatedArrayStart)}${nextEntries}${updated.slice(updatedArrayEnd)}`
  return updated
}
