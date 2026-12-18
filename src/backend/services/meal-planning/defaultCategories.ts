import type { MealCategoryDefinition, MealCategoryIconKey } from '@backend/models'

type SeedCategory = Omit<MealCategoryDefinition, 'createdAt' | 'updatedAt'> & { iconKey: MealCategoryIconKey }

export const DEFAULT_MEAL_CATEGORIES: SeedCategory[] = [
  { id: '53484f79-2137-57f0-8380-aee834cfd475', name: 'Café da manhã', normalizedName: 'cafe da manha', iconKey: 'coffee', sortOrder: 10, isDefault: true },
  { id: '1b033bff-4406-507d-8245-7840be29cb95', name: 'Almoço', normalizedName: 'almoco', iconKey: 'soup', sortOrder: 20, isDefault: true },
  { id: '00238e62-8fa3-52c1-acee-c31226c203af', name: 'Lanche', normalizedName: 'lanche', iconKey: 'apple', sortOrder: 30, isDefault: true },
  { id: 'f46ae0b0-d476-5930-ae98-851860d08d18', name: 'Jantar', normalizedName: 'jantar', iconKey: 'moon', sortOrder: 40, isDefault: true }
]
