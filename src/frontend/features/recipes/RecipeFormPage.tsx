import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Ingredient, RecipeIngredient, RecipeStep } from '@backend/models'
import { RecipeImagePicker } from './components/RecipeImagePicker'
import { RecipeImageError, type OptimizedRecipeImage } from '@backend/services/recipes/recipeImageService'
import { recipeController } from '@backend/controllers/RecipeController'
import { PageLoadingSkeleton } from '../shared/components/LoadingSkeletons'
import { ingredientService } from '@backend/services/ingredients/ingredientService'
import { preferenceService } from '@backend/services/settings/preferenceService'
import type { RecipeDraft } from '@backend/services/recipes/recipeService'
import { AccessibleDialog } from '../shared/components/AccessibleDialog'
import { mealPlanService } from '@backend/services/meal-planning/mealPlanService'

interface IngredientDraft { ingredientId?: string; ingredientName: string; brand?: string; quantity: string; unit: string; note: string }
const emptyIngredient = (): IngredientDraft => ({ ingredientName: '', quantity: '', unit: '', note: '' })
const emptyStep = (): RecipeStep => ({ order: 1, instruction: '' })

export function RecipeFormPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const planId = !editing ? searchParams.get('planId') : null
  const planningDate = (location.state as { planningDate?: string } | null)?.planningDate
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [prepTime, setPrepTime] = useState('')
  const [servings, setServings] = useState('2')
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([emptyIngredient()])
  const [ingredientSuggestions, setIngredientSuggestions] = useState<Record<number, Ingredient[]>>({})
  const suggestionRequests = useRef<Record<number, number>>({})
  const [steps, setSteps] = useState<RecipeStep[]>([emptyStep()])
  const [recipeImage, setRecipeImage] = useState<Blob | null>(null)
  const [imageUpdate, setImageUpdate] = useState<OptimizedRecipeImage | null | undefined>(undefined)
  const [pendingSave, setPendingSave] = useState<{ draft: RecipeDraft; dates: string[] } | null>(null)

  useEffect(() => {
    if (!id) return
    let alive = true
    recipeController.loadEditor(id)
      .then((result) => {
        if (!alive) return
        if (!result) { setError('Essa receita não foi encontrada.'); return }
        const { recipe, image } = result
        setName(recipe.name)
        setDescription(recipe.description ?? '')
        setCategory(recipe.category ?? '')
        setPrepTime(recipe.prepTimeMinutes?.toString() ?? '')
        setServings(recipe.servings.toString())
        setIngredients(recipe.ingredients.length ? recipe.ingredients.map((item) => ({ ingredientId: item.ingredientId, ingredientName: item.ingredientName, brand: item.brand, quantity: item.quantity?.toString() ?? '', unit: item.unit ?? '', note: item.note ?? '' })) : [emptyIngredient()])
        setSteps(recipe.steps.length ? recipe.steps.map((step) => ({ ...step })) : [emptyStep()])
        setRecipeImage(image)
      })
      .catch(() => { if (alive) setError('Não foi possível carregar essa receita.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [id])

  function updateIngredient(index: number, patch: Partial<IngredientDraft>) {
    setIngredients((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  function searchIngredients(index: number, ingredientName: string) {
    updateIngredient(index, { ingredientName, ingredientId: undefined, brand: undefined })
    const requestId = (suggestionRequests.current[index] ?? 0) + 1
    suggestionRequests.current[index] = requestId
    if (ingredientName.trim().length < 2) {
      setIngredientSuggestions((current) => ({ ...current, [index]: [] }))
      return
    }
    void ingredientService.suggest(ingredientName).then((matches) => {
      if (suggestionRequests.current[index] === requestId) setIngredientSuggestions((current) => ({ ...current, [index]: matches.slice(0, 5) }))
    }).catch(() => setIngredientSuggestions((current) => ({ ...current, [index]: [] })))
  }

  function selectIngredient(index: number, ingredient: Ingredient) {
    updateIngredient(index, { ingredientId: ingredient.id, ingredientName: ingredient.name, brand: ingredient.brand })
    setIngredientSuggestions((current) => ({ ...current, [index]: [] }))
  }

  function updateStep(index: number, instruction: string) {
    setSteps((current) => current.map((step, stepIndex) => stepIndex === index ? { ...step, instruction } : step))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const recipeIngredients: RecipeIngredient[] = ingredients.map((item) => ({
        ingredientId: item.ingredientId,
        ingredientName: item.ingredientName,
        normalizedName: '',
        brand: item.brand,
        normalizedBrand: '',
        quantity: item.quantity.trim() ? Number(item.quantity.replace(',', '.')) : undefined,
        unit: item.unit || undefined,
        note: item.note || undefined
      }))
      const draft: RecipeDraft = {
        id,
        name,
        description,
        category,
        prepTimeMinutes: prepTime ? Number(prepTime) : undefined,
        servings: Number(servings),
        ingredients: recipeIngredients,
        steps
      }
      if (id) {
        const dates = await recipeController.futurePlanDates(id)
        const behavior = dates.length ? await preferenceService.getPlannedRecipeEditBehavior() : 'keep-snapshot'
        if (dates.length && behavior === 'ask') { setPendingSave({ draft, dates }); return }
        await recipeController.saveWithFutureChoice(draft, imageUpdate, behavior === 'update-future')
      } else {
        const saved = await recipeController.save(draft, imageUpdate)
        if (planId) {
          try {
            await mealPlanService.addRecipe(planId, saved.id)
            navigate('/planejamento', { state: { planningDate, notice: 'Receita criada e adicionada à refeição.' } })
          } catch {
            navigate('/planejamento', { state: { planningDate, notice: 'Receita salva. Não foi possível adicioná-la à refeição original.' } })
          }
          return
        }
      }
      navigate('/receitas')
    } catch (cause) {
      setError(cause instanceof RecipeImageError ? cause.message : cause instanceof Error ? cause.message : 'Não foi possível salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmFutureUpdate(updateFuture: boolean) {
    if (!pendingSave) return
    setSaving(true); setError('')
    try {
      await recipeController.saveWithFutureChoice(pendingSave.draft, imageUpdate, updateFuture)
      setPendingSave(null); navigate('/receitas')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a receita.')
      setPendingSave(null)
    } finally { setSaving(false) }
  }

  if (loading) return <PageLoadingSkeleton />

  return <section className="recipe-form-page">
    <Link className="recipe-back-link" to={planId ? '/planejamento' : '/receitas'} state={planId ? { planningDate } : undefined}><ArrowLeft size={16} /> {planId ? 'Voltar ao planejamento' : 'Voltar às receitas'}</Link>
    <header className="recipe-form-heading"><div className="eyebrow"><span className="eyebrow-line" />SEU REPERTÓRIO</div><h1>{editing ? 'Editar receita' : 'Nova receita'}<em>.</em></h1><p>Guarde os ingredientes e o modo de preparo para encontrar depois.</p></header>
    {error && <div className="recipe-form-error" role="alert">{error}</div>}
    {pendingSave && <AccessibleDialog titleId="future-choice-title" onClose={() => { if (!saving) setPendingSave(null) }}><h2 id="future-choice-title">Atualizar refeições futuras?</h2><p>Esta receita está em {pendingSave.dates.length} refeição(ões) futura(s) planejada(s). Escolha se os ingredientes e porções dessas refeições devem acompanhar a edição.</p><p className="choice-dates">{pendingSave.dates.map((date) => date.split('-').reverse().join('/')).join(' · ')}</p><div className="choice-actions"><button type="button" onClick={() => setPendingSave(null)}>Cancelar</button><button type="button" disabled={saving} onClick={() => void confirmFutureUpdate(false)}>Manter planejamento</button><button type="button" className="button-primary" disabled={saving} onClick={() => void confirmFutureUpdate(true)}>Atualizar futuras</button></div></AccessibleDialog>}
    <form className="recipe-form" onSubmit={(event) => { void handleSubmit(event) }}>
      <section className="recipe-form-section"><h2>Sobre a receita</h2><div className="recipe-form-grid"><label className="recipe-field recipe-field-wide">Nome da receita<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Sopa cremosa de abóbora" /></label><label className="recipe-field recipe-field-wide">Descrição <span>opcional</span><textarea rows={2} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Uma descrição curta para lembrar dessa receita" /></label><label className="recipe-field">Categoria <span>opcional</span><input maxLength={50} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Ex.: Massas" /></label><label className="recipe-field">Preparo (min) <span>opcional</span><input type="number" min="1" max="1440" value={prepTime} onChange={(event) => setPrepTime(event.target.value)} placeholder="30" /></label><label className="recipe-field">Porções<input required type="number" min="1" max="100" value={servings} onChange={(event) => setServings(event.target.value)} /></label></div><RecipeImagePicker image={recipeImage} onChange={(image) => { setImageUpdate(image); setRecipeImage(image?.blob ?? null) }} /></section>

      <section className="recipe-form-section"><div className="recipe-form-section-heading"><div><h2>Ingredientes</h2><p>Quantidade pode ficar vazia para itens “a gosto”. Selecione uma sugestão para vincular ao catálogo.</p></div><button type="button" className="recipe-add-row" onClick={() => setIngredients((current) => [...current, emptyIngredient()])}><Plus size={15} /> Adicionar</button></div><div className="recipe-ingredient-fields">{ingredients.map((item, index) => <div className="recipe-ingredient-row-wrap" key={index}><div className="recipe-ingredient-row"><label className="recipe-field ingredient-name-field">Ingrediente<input value={item.ingredientName} onChange={(event) => searchIngredients(index, event.target.value)} placeholder="Ex.: abóbora" autoComplete="off" />{item.ingredientId && <small className="ingredient-linked-note">Vinculado ao catálogo{item.brand ? ` · ${item.brand}` : ''}</small>}</label><label className="recipe-field ingredient-quantity-field">Quantidade<input inputMode="decimal" value={item.quantity} onChange={(event) => updateIngredient(index, { quantity: event.target.value })} placeholder="500" /></label><label className="recipe-field ingredient-unit-field">Unidade<input list="recipe-units" value={item.unit} onChange={(event) => updateIngredient(index, { unit: event.target.value })} placeholder="g" /></label><label className="recipe-field ingredient-note-field">Observação<input value={item.note} onChange={(event) => updateIngredient(index, { note: event.target.value })} placeholder="picada, a gosto…" /></label><button type="button" className="recipe-remove-row" aria-label={`Remover ingrediente ${index + 1}`} onClick={() => setIngredients((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={16} /></button></div>{ingredientSuggestions[index]?.length ? <div className="ingredient-suggestions" role="listbox" aria-label={`Sugestões para ${item.ingredientName}`}>{ingredientSuggestions[index].map((suggestion) => <button type="button" role="option" aria-selected="false" key={suggestion.id} onClick={() => selectIngredient(index, suggestion)}><span>{suggestion.name}</span>{suggestion.brand && <small>{suggestion.brand}</small>}</button>)}</div> : null}</div>)}</div><datalist id="recipe-units"><option value="g"/><option value="kg"/><option value="ml"/><option value="l"/><option value="un"/><option value="colher de sopa"/><option value="colher de chá"/><option value="xícara"/></datalist></section>

      <section className="recipe-form-section"><div className="recipe-form-section-heading"><div><h2>Modo de preparo</h2><p>Organize as etapas na ordem em que serão feitas.</p></div><button type="button" className="recipe-add-row" onClick={() => setSteps((current) => [...current, { order: current.length + 1, instruction: '' }])}><Plus size={15} /> Adicionar etapa</button></div><div className="recipe-step-list">{steps.map((step, index) => <label className="recipe-step-row" key={index}><span className="recipe-step-number">{index + 1}</span><textarea rows={2} value={step.instruction} onChange={(event) => updateStep(index, event.target.value)} placeholder="Descreva esta etapa…" aria-label={`Etapa ${index + 1}`} /><button type="button" className="recipe-remove-row" aria-label={`Remover etapa ${index + 1}`} onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}><Trash2 size={16} /></button></label>)}</div></section>

      <footer className="recipe-form-actions"><Link className="recipe-cancel-button" to={planId ? '/planejamento' : '/receitas'} state={planId ? { planningDate } : undefined}>Cancelar</Link><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Salvando…' : planId ? 'Salvar e adicionar à refeição' : <><Save size={16} /> Salvar receita</>}</button></footer>
    </form>
  </section>
}
