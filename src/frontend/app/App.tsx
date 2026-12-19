import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { PageLoadingSkeleton } from '../features/shared/components/LoadingSkeletons'
import { AppShell } from './AppShell'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { RecipeCatalogPage } from '../features/recipes/RecipeCatalogPage'
import { RecipeFormPage } from '../features/recipes/RecipeFormPage'
import { IngredientCatalogPage } from '../features/ingredients/IngredientCatalogPage'
import { MealPlanningPage } from '../features/meal-planning/MealPlanningPage'
import { PantryPage } from '../features/pantry/PantryPage'
const ShareMenuPage = lazy(() => import('../features/whatsapp/ShareMenuPage').then((module) => ({ default: module.ShareMenuPage })))
const ShoppingPage = lazy(() => import('../features/shopping/ShoppingPage').then((module) => ({ default: module.ShoppingPage })))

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
        <Route path="/compras" element={<Suspense fallback={<PageLoadingSkeleton />}><ShoppingPage /></Suspense>} />
        <Route path="/despensa" element={<PantryPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route path="/compartilhar-cardapio" element={<Suspense fallback={<PageLoadingSkeleton />}><ShareMenuPage /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}
