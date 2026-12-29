import { Archive, Check, Settings2 } from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { MealCategoryDefinition, MealCategoryIconKey, PlannedRecipeEditBehavior } from '@backend/models'
import { MealCategoryIcon } from '../meal-planning/components/MealCategoryIcon'
import { mealCategoryService } from '@backend/services/meal-planning/mealCategoryService'
import { preferenceService } from '@backend/services/settings/preferenceService'
import { InstallAppSection } from './InstallAppSection'
import { StorageSection } from './StorageSection'
import { AppUpdateSection } from './AppUpdateSection'
const BackupSection = lazy(() => import('./BackupSection').then((module) => ({ default: module.BackupSection })))

const behaviorOptions: { value: PlannedRecipeEditBehavior; title: string; description: string }[] = [
  { value: 'ask', title: 'Perguntar sempre', description: 'Ao salvar uma receita planejada, você escolhe se atualiza as refeições futuras.' },
  { value: 'update-future', title: 'Atualizar automaticamente', description: 'As refeições futuras passam a usar as alterações da receita.' },
  { value: 'keep-snapshot', title: 'Manter como foi planejado', description: 'As refeições já planejadas continuam com seus ingredientes originais.' }
]

const iconOptions: { value: MealCategoryIconKey; label: string }[] = [
  { value: 'coffee', label: 'Café' },
  { value: 'soup', label: 'Tigela' },
  { value: 'apple', label: 'Fruta' },
  { value: 'moon', label: 'Lua' },
  { value: 'salad', label: 'Salada' },
  { value: 'carrot', label: 'Cenoura' },
  { value: 'cookie', label: 'Biscoito' },
  { value: 'utensils', label: 'Talheres' }
]

export function SettingsPage() {
  const [behavior, setBehavior] = useState<PlannedRecipeEditBehavior>('ask')
  const [savedBehavior, setSavedBehavior] = useState<PlannedRecipeEditBehavior>('ask')
  const [categories, setCategories] = useState<MealCategoryDefinition[]>([])
  const [name, setName] = useState('')
  const [iconKey, setIconKey] = useState<MealCategoryIconKey>('utensils')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  async function refreshCategories() {
    setCategories(await mealCategoryService.listActive())
  }

  useEffect(() => {
    Promise.all([preferenceService.getPlannedRecipeEditBehavior(), mealCategoryService.listActive()])
      .then(([savedBehavior, savedCategories]) => {
        setBehavior(savedBehavior)
        setSavedBehavior(savedBehavior)
        setCategories(savedCategories)
      })
      .catch(() => setMessage('Não foi possível carregar as configurações locais.'))
      .finally(() => setLoading(false))
  }, [])

  async function saveBehavior() {
    setMessage('')
    try {
      await preferenceService.setPlannedRecipeEditBehavior(behavior)
      setSavedBehavior(behavior)
      setMessage('Preferência salva neste dispositivo.')
    } catch {
      setMessage('Não foi possível salvar a preferência.')
    }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    try {
      await mealCategoryService.create(name, iconKey)
      setName('')
      await refreshCategories()
      setMessage('Categoria adicionada.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível adicionar a categoria.')
    }
  }

  async function archiveCategory(category: MealCategoryDefinition) {
    try {
      await mealCategoryService.archive(category.id)
      await refreshCategories()
      setMessage(`“${category.name}” foi arquivada. As refeições antigas continuam no histórico.`)
    } catch {
      setMessage('Não foi possível arquivar a categoria.')
    }
  }

  return (
    <section className="settings-page">
      <div className="eyebrow"><span className="eyebrow-line" /> DO SEU JEITO</div>
      <h1>Configurações<em>.</em></h1>
      <p className="settings-intro">Pequenos ajustes para o planejamento funcionar do jeito que combina com você.</p>

      {message && <div className="settings-message" role="status"><Check size={16} />{message}</div>}
      {loading ? <div className="settings-loading">Carregando suas preferências…</div> : <>
        <InstallAppSection />
        <AppUpdateSection />
        <StorageSection />
        <section className="settings-section"><h2>Contatos do WhatsApp</h2><p>Cadastre destinatários e prepare mensagens do cardápio.</p><Link className="button-primary" to="/compartilhar-cardapio">Gerenciar contatos</Link></section>
        <Suspense fallback={<p className="settings-loading">Carregando opções de backup…</p>}><BackupSection /></Suspense>
        <section className="settings-section" aria-labelledby="recipe-edit-heading">
          <div className="settings-section-heading"><span className="settings-section-icon"><Settings2 size={18} /></span><div><h2 id="recipe-edit-heading">Quando uma receita planejada mudar</h2><p>Escolha o que acontece com as refeições futuras que usam essa receita.</p></div></div>
          <div className="preference-options">
            {behaviorOptions.map((option) => <label className={`preference-option${behavior === option.value ? ' selected' : ''}`} key={option.value}>
              <input type="radio" name="planned-recipe-edit" value={option.value} checked={behavior === option.value} onChange={() => setBehavior(option.value)} />
              <span className="radio-indicator" />
              <span><strong>{option.title}</strong><small>{option.description}</small></span>
            </label>)}
          </div>
          {behavior !== savedBehavior && <div className="choice-actions"><button type="button" onClick={() => setBehavior(savedBehavior)}>Cancelar</button><button type="button" className="button-primary" onClick={() => void saveBehavior()}>Salvar preferência</button></div>}
          <p className="settings-footnote">A primeira opção é o padrão. Refeições passadas permanecem como foram registradas.</p>
        </section>

        <section className="settings-section" aria-labelledby="categories-heading">
          <div className="settings-section-heading"><span className="settings-section-icon"><Archive size={18} /></span><div><h2 id="categories-heading">Categorias de refeição</h2><p>Adicione categorias e repita uma categoria quantas vezes quiser no mesmo dia.</p></div></div>
          <form className="category-create-form" onSubmit={(event) => void createCategory(event)}>
            <label className="settings-field"><span>Nome da categoria</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Ceia" maxLength={40} required /></label>
            <label className="settings-field icon-field"><span>Ícone</span><select value={iconKey} onChange={(event) => setIconKey(event.target.value as MealCategoryIconKey)}>{iconOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            <button className="button-primary category-submit" type="submit">Adicionar categoria</button>
          </form>
          <div className="category-list">
            {categories.map((category) => <div className="category-row" key={category.id}>
              <span className="category-icon"><MealCategoryIcon name={category.iconKey} size={18} /></span>
              <span className="category-name">{category.name}{category.isDefault && <small>Inicial</small>}</span>
              <button className="category-archive" type="button" onClick={() => void archiveCategory(category)} aria-label={`Arquivar ${category.name}`}>Arquivar</button>
            </div>)}
          </div>
        </section>
      </>}
    </section>
  )
}
