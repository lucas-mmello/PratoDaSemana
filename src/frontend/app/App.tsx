import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './AppShell'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { RecipeCatalogPage } from '../features/recipes/RecipeCatalogPage'
import { RecipeFormPage } from '../features/recipes/RecipeFormPage'
import { IngredientCatalogPage } from '../features/ingredients/IngredientCatalogPage'
import { MealPlanningPage } from '../features/meal-planning/MealPlanningPage'
import { ShoppingPage } from '../features/shopping/ShoppingPage'
import { PantryPage } from '../features/pantry/PantryPage'

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/planejamento" element={<MealPlanningPage />} />
        <Route path="/receitas" element={<RecipeCatalogPage />} />
        <Route path="/receitas/nova" element={<RecipeFormPage />} />
        <Route path="/receitas/:id" element={<RecipeFormPage />} />
        <Route path="/ingredientes" element={<IngredientCatalogPage />} />
        <Route path="/compras" element={<ShoppingPage />} />
        <Route path="/despensa" element={<PantryPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}
