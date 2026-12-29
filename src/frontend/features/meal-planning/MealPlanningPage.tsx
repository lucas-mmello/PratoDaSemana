import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Plus, SkipForward, Trash2 } from 'lucide-react'
import type { MealCategoryDefinition, MealPlan, Recipe } from '@backend/models'
import { mealCategoryService } from '@backend/services/meal-planning/mealCategoryService'
import { mealPlanService } from '@backend/services/meal-planning/mealPlanService'
import { recipeController } from '@backend/controllers/RecipeController'
import { MealCategoryIcon } from './components/MealCategoryIcon'

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function mondayOf(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return monday
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + days)
  return next
}

function formatDay(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

function formatRange(start: Date, end: Date): string {
  const formatter = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })
  return `${formatter.format(start)} – ${formatter.format(end)}`
}

const weekdayNames = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']

export function MealPlanningPage() {
  const location = useLocation()
  const returnState = location.state as { planningDate?: string; notice?: string } | null
  const [weekStart, setWeekStart] = useState(() => {
    const value = returnState?.planningDate
    const parsed = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00') : new Date()
    return mondayOf(Number.isNaN(parsed.getTime()) ? new Date() : parsed)
  })
  const [categories, setCategories] = useState<MealCategoryDefinition[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [plans, setPlans] = useState<MealPlan[]>([])
  const [newMealFor, setNewMealFor] = useState<string | null>(null)
  const [newCategory, setNewCategory] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [recordMealFor, setRecordMealFor] = useState<string | null>(null)
  const [recordCategory, setRecordCategory] = useState('')
  const [recordRecipe, setRecordRecipe] = useState('')
  const [recordName, setRecordName] = useState('')
  const [recordServings, setRecordServings] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(returnState?.notice ?? '')

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart])
  const weekEnd = weekDays[6]
  const startDate = dateKey(weekStart)
  const endDate = dateKey(weekEnd)

  const refresh = useCallback(async () => {
    setError('')
    try {
      const [nextCategories, nextRecipes, nextPlans] = await Promise.all([
        mealCategoryService.listActive(), recipeController.list(), mealPlanService.listRange(startDate, endDate)
      ])
      setCategories(nextCategories)
      setRecipes(nextRecipes)
      setPlans(nextPlans)
    } catch {
      setError('Não foi possível carregar o planejamento desta semana.')
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => { void refresh() }, [refresh])

  async function createOccurrence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newMealFor || !newCategory) return
    setError('')
    try {
      await mealPlanService.addOccurrence(newMealFor, newCategory, newLabel)
      setNewMealFor(null)
      setNewLabel('')
      setNotice('Refeição adicionada ao planejamento.')
      await refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível adicionar a refeição.')
    }
  }

  async function recordUnplanned(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!recordMealFor || !recordCategory) return
    await runAction(() => mealPlanService.recordUnplannedMeal(recordMealFor, recordCategory, recordRecipe || undefined, recordName, recordServings), 'Refeição realizada salva no histórico.')
    setRecordMealFor(null); setRecordRecipe(''); setRecordName(''); setRecordServings(1)
  }

  async function runAction(action: () => Promise<unknown>, successMessage: string) {
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(successMessage)
      await refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar a refeição.')
    }
  }

  async function saveActualRecipe(event: FormEvent<HTMLFormElement>, plan: MealPlan, itemIndex: number) {
    event.preventDefault()
    const actualItem = plan.actualItems?.[itemIndex]
    if (!actualItem) return
    const formData = new FormData(event.currentTarget)
    const servings = Number(formData.get('servings'))
    const ingredientSnapshot = actualItem.ingredientSnapshot.map((ingredient, index) => {
      const rawQuantity = formData.get(`ingredient-${index}`)
      return { ...ingredient, quantity: typeof rawQuantity === 'string' && rawQuantity.trim() ? Number(rawQuantity) : undefined }
    })
    await runAction(
      () => mealPlanService.updateActualRecipe(plan.id, itemIndex, { ...actualItem, servings, ingredientSnapshot }),
      'Consumo real atualizado no histórico.'
    )
  }

  const today = dateKey(new Date())

  return <section className="meal-planning-page">
    <header className="meal-planning-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> SUA SEMANA</div><h1>Planejamento<em>.</em></h1><p>Escolha os dias e as refeições que quer organizar. Você pode repetir categorias no mesmo dia.</p></div>
      <div className="week-controls"><button type="button" aria-label="Semana anterior" onClick={() => setWeekStart((date) => addDays(date, -7))}><ChevronLeft size={18} /></button><span><CalendarDays size={15} />{formatRange(weekStart, weekEnd)}</span><button type="button" aria-label="Próxima semana" onClick={() => setWeekStart((date) => addDays(date, 7))}><ChevronRight size={18} /></button><button type="button" className="week-today" onClick={() => setWeekStart(mondayOf(new Date()))}>Hoje</button></div>
    </header>
    <Link className="button-primary share-planning-link" to="/compartilhar-cardapio">Compartilhar cardápio no WhatsApp</Link>

    {notice && <div className="meal-planning-notice" role="status"><Check size={16} />{notice}</div>}
    {error && <div className="recipe-form-error" role="alert">{error}<button type="button" onClick={() => { setLoading(true); void refresh() }}>Tentar novamente</button></div>}
    {!loading && !error && recipes.length === 0 && <div className="planning-setup-hint"><span>Seu catálogo de receitas está vazio. Crie uma receita agora ou diretamente em uma refeição.</span><Link className="meal-create-recipe-link" to="/receitas/nova"><Plus size={14} /> Criar receita</Link></div>}
    {!loading && !error && categories.length === 0 && <div className="planning-setup-hint"><span>Cadastre uma categoria para planejar refeições.</span><Link className="meal-create-recipe-link" to="/configuracoes">Abrir configurações</Link></div>}
    {loading ? <div className="meal-planning-loading" role="status">Carregando sua semana…</div> : <div className="meal-week-list">
      {weekDays.map((date, index) => {
        const key = dateKey(date)
        const dayPlans = plans.filter((plan) => plan.date === key).sort((a, b) => a.categoryName.localeCompare(b.categoryName, 'pt-BR') || a.occurrence - b.occurrence)
        return <article className={`meal-day-card${key === today ? ' is-today' : ''}`} key={key}>
          <header className="meal-day-heading"><div><span className="meal-day-weekday">{weekdayNames[index]}</span><h2>{formatDay(date).replace(/^\S+\s/, '')}</h2>{key === today && <span className="meal-today-badge">Hoje</span>}</div><div className="meal-day-actions"><button type="button" className="meal-add-button" onClick={() => { setNewMealFor((current) => current === key ? null : key); setNewCategory(categories[0]?.id ?? '') }}><Plus size={15} /> Planejar refeição</button><button type="button" className="meal-add-button meal-record-button" onClick={() => { setRecordMealFor((current) => current === key ? null : key); setRecordCategory(categories[0]?.id ?? '') }}><Check size={15} /> Registrar realizada</button></div></header>

          {newMealFor === key && <form className="meal-create-form" onSubmit={(event) => void createOccurrence(event)}><label>Categoria<select required value={newCategory} onChange={(event) => setNewCategory(event.target.value)}><option value="" disabled>Selecione</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Nome opcional<input value={newLabel} onChange={(event) => setNewLabel(event.target.value)} placeholder="Ex.: almoço com a família" maxLength={60} /></label><button type="submit" className="button-primary">Criar refeição</button></form>}

          {recordMealFor === key && <form className="meal-create-form" onSubmit={(event) => void recordUnplanned(event)}><label>Categoria<select required value={recordCategory} onChange={(event) => setRecordCategory(event.target.value)}><option value="" disabled>Selecione</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Receita cadastrada (opcional)<select value={recordRecipe} onChange={(event) => { const selected = recipes.find((recipe) => recipe.id === event.target.value); setRecordRecipe(event.target.value); if (selected) { setRecordName(selected.name); setRecordServings(selected.servings) } }}><option value="">Outra receita</option>{recipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}</select></label><label>O que foi preparado<input required value={recordName} onChange={(event) => setRecordName(event.target.value)} maxLength={100} /></label><label>Porções<input required type="number" min="1" max="100" step="1" value={recordServings} onChange={(event) => setRecordServings(Number(event.target.value))} /></label><button type="submit" className="button-primary">Salvar no histórico</button></form>}

          {dayPlans.length === 0 ? <div className="meal-day-empty">Nenhuma refeição planejada para este dia.</div> : <div className="meal-occurrence-list">{dayPlans.map((plan) => {
            const candidates = recipes.filter((recipe) => !plan.items.some((item) => item.recipeId === recipe.id))
            const statusLabel = plan.status === 'completed' ? 'Realizada' : plan.status === 'skipped' ? 'Pulada' : 'Planejada'
            return <section className="meal-occurrence-card" key={plan.id}>
              <div className="meal-occurrence-heading"><span className="meal-category-icon"><MealCategoryIcon name={categories.find((category) => category.id === plan.categoryId)?.iconKey ?? 'utensils'} size={16} /></span><div><h3>{plan.label || plan.categoryName}{plan.occurrence > 1 && <small> · {plan.occurrence}ª</small>}</h3><span className={`meal-status status-${plan.status}`}><Circle size={8} fill="currentColor" />{statusLabel}{plan.origin === 'unplanned' ? ' · Fora do plano' : ''}</span></div></div>
              {plan.items.length ? <ul className="meal-recipe-list">{plan.items.map((item) => <li key={item.recipeId}><span>{item.recipeName}<small>{item.servings} {item.servings === 1 ? 'porção' : 'porções'}</small></span>{plan.status === 'planned' && <button type="button" aria-label={`Remover ${item.recipeName}`} onClick={() => void runAction(() => mealPlanService.removeRecipe(plan.id, item.recipeId), 'Receita removida da refeição.')}><Trash2 size={14} /></button>}</li>)}</ul> : <p className="meal-no-recipes">Ainda sem receitas nesta refeição.</p>}
              {plan.status === 'planned' && <div className="meal-occurrence-actions">{candidates.length > 0 && <label className="meal-recipe-select"><Plus size={14} /><select aria-label="Adicionar receita à refeição" value="" onChange={(event) => { if (event.target.value) void runAction(() => mealPlanService.addRecipe(plan.id, event.target.value), 'Receita adicionada à refeição.') }}><option value="">Adicionar receita…</option>{candidates.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}</select></label>}<Link className="meal-create-recipe-link" to={`/receitas/nova?planId=${encodeURIComponent(plan.id)}`} state={{ planningDate: plan.date }}><Plus size={14} /> Criar receita</Link><button type="button" className="meal-complete-button" disabled={!plan.items.length} onClick={() => void runAction(() => mealPlanService.markCompleted(plan.id), 'Refeição marcada como realizada.') }><Check size={14} /> Realizada</button><button type="button" className="meal-skip-button" onClick={() => { if (window.confirm('Marcar esta refeição como pulada?')) void runAction(() => mealPlanService.markSkipped(plan.id), 'Refeição marcada como pulada.') }}><SkipForward size={14} /> Pular</button></div>}
              {plan.status === 'completed' && plan.actualItems && <div className="meal-actual-records"><p className="meal-completed-note">Histórico salvo. Ajuste as porções e quantidades realmente consumidas:</p>{plan.actualItems.map((actualItem, itemIndex) => <form className="meal-actual-form" key={`${actualItem.recipeId ?? actualItem.recipeName}-${itemIndex}`} onSubmit={(event) => void saveActualRecipe(event, plan, itemIndex)}><div className="meal-actual-heading"><strong>{actualItem.recipeName}</strong><label>Porções consumidas<input aria-label={`Porções consumidas de ${actualItem.recipeName}`} name="servings" type="number" min="1" max="100" step="1" defaultValue={actualItem.servings} required /></label></div>{actualItem.ingredientSnapshot.length ? <div className="meal-actual-ingredients">{actualItem.ingredientSnapshot.map((ingredient, ingredientIndex) => <label key={`${ingredient.ingredientId ?? ingredient.normalizedName}-${ingredientIndex}`}><span>{ingredient.ingredientName}{ingredient.unit ? ` (${ingredient.unit})` : ''}</span><input aria-label={`Quantidade consumida de ${ingredient.ingredientName}`} name={`ingredient-${ingredientIndex}`} type="number" min="0" step="any" defaultValue={ingredient.quantity ?? ''} placeholder="Não registrado" /></label>)}</div> : <p className="meal-no-recipes">Esta receita não tem quantidades de ingredientes para ajustar.</p>}<button className="meal-save-actual" type="submit"><Check size={13} /> Salvar consumo</button></form>)}</div>}
            </section>
          })}</div>}
        </article>
      })}
    </div>}
    {!loading && recipes.length === 0 && <p className="meal-planning-tip">Cadastre receitas para adicioná-las às refeições planejadas.</p>}
    {!loading && categories.length === 0 && <p className="meal-planning-tip">Cadastre categorias nas <a href="/configuracoes">configurações</a> para começar.</p>}
  </section>
}
