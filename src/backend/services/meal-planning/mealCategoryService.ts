import { createId } from '@shared/utils/createId'
import { normalizeText } from '@shared/utils/normalizeText'
import { MealCategoryModel, type MealCategoryDefinition, type MealCategoryIconKey } from '@backend/models'
import { mealCategoryRepository, type MealCategoryRepositoryContract } from '@backend/repositories/meal-planning/mealCategoryRepository'

const allowedIcons: MealCategoryIconKey[] = ['coffee', 'soup', 'apple', 'moon', 'salad', 'carrot', 'cookie', 'utensils']

export class MealCategoryService {
  constructor(private readonly repository: MealCategoryRepositoryContract) {}

  listActive(): Promise<MealCategoryDefinition[]> {
    return this.repository.listActive()
  }

  async create(nameInput: string, iconKey: MealCategoryIconKey = 'utensils'): Promise<MealCategoryDefinition> {
    const name = nameInput.trim()
    const normalizedName = normalizeText(name)
    if (!normalizedName) throw new Error('Informe o nome da categoria.')
    const duplicate = await this.repository.findByName(normalizedName)
    if (duplicate && !duplicate.archivedAt) throw new Error('Já existe uma categoria com esse nome.')
    if (!allowedIcons.includes(iconKey)) throw new Error('Escolha um ícone da lista disponível.')

    if (duplicate?.archivedAt) {
      const restored = new MealCategoryModel({ ...duplicate, name, iconKey, archivedAt: undefined }).touch()
      await this.repository.save(restored.toRecord())
      return restored.toRecord()
    }

    const existing = await this.repository.listAll()
    const timestamp = new Date().toISOString()
    const category = new MealCategoryModel({
      id: createId(),
      name,
      normalizedName,
      iconKey,
      sortOrder: existing.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 10,
      isDefault: false,
      createdAt: timestamp,
      updatedAt: timestamp
    })
    await this.repository.save(category.toRecord())
    return category.toRecord()
  }

  async rename(id: string, nameInput: string): Promise<MealCategoryDefinition> {
    const category = await this.repository.findById(id)
    if (!category) throw new Error('A categoria não foi encontrada.')

    const name = nameInput.trim()
    const normalizedName = normalizeText(name)
    if (!normalizedName) throw new Error('Informe o nome da categoria.')
    const duplicate = await this.repository.findByName(normalizedName)
    if (duplicate && duplicate.id !== id) throw new Error('Já existe uma categoria com esse nome.')

    const updated = new MealCategoryModel({ ...category, name, normalizedName }).touch()
    await this.repository.save(updated.toRecord())
    return updated.toRecord()
  }

  async archive(id: string): Promise<void> {
    const category = await this.repository.findById(id)
    if (!category) return
    const archivedAt = new Date().toISOString()
    await this.repository.archive(id, archivedAt)
  }
}

export const mealCategoryService = new MealCategoryService(mealCategoryRepository)
