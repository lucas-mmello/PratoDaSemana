import { Apple, Carrot, Coffee, Cookie, Moon, Salad, Soup, Utensils } from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import type { ComponentType } from 'react'
import type { MealCategoryIconKey } from '@backend/models'

const icons = {
  coffee: Coffee,
  soup: Soup,
  apple: Apple,
  moon: Moon,
  salad: Salad,
  carrot: Carrot,
  cookie: Cookie,
  utensils: Utensils
} satisfies Record<MealCategoryIconKey, ComponentType<LucideProps>>

export function MealCategoryIcon({ name, ...props }: LucideProps & { name: MealCategoryIconKey }) {
  const Icon = icons[name]
  return <Icon aria-hidden="true" {...props} />
}
