import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Leaf, Plus, Search, Tags } from 'lucide-react'
import type { Ingredient } from '@backend/models'
import { ingredientService } from '@backend/services/ingredients/ingredientService'
import { normalizeText } from '@shared/utils/normalizeText'

export function IngredientCatalogPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(40)
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [category, setCategory] = useState('')
  const [aliases, setAliases] = useState('')
  const [aliasDrafts, setAliasDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refresh() {
    setError('')
    try { setIngredients(await ingredientService.list()) }
    catch { setError('Não foi possível carregar o catálogo de ingredientes.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void refresh() }, [])

  const visibleIngredients = useMemo(() => {
    const term = normalizeText(query)
    return ingredients.filter((ingredient) => !term || normalizeText([
      ingredient.name, ingredient.brand ?? '', ingredient.category ?? '', ...ingredient.aliases
    ].join(' ')).includes(term))
  }, [ingredients, query])

  async function createIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      await ingredientService.create({
        name,
        brand,
        category,
        aliases: aliases.split(',').map((alias) => alias.trim()).filter(Boolean)
      })
      setName('')
      setBrand('')
      setCategory('')
      setAliases('')
      await refresh()
      setNotice('Ingrediente adicionado ao catálogo.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o ingrediente.')
    }
  }

  async function addAlias(ingredient: Ingredient) {
    const alias = aliasDrafts[ingredient.id]?.trim()
    if (!alias) return
    setError('')
    try {
      await ingredientService.addAlias(ingredient.id, alias)
      setAliasDrafts((current) => ({ ...current, [ingredient.id]: '' }))
      await refresh()
      setNotice(`Sinônimo adicionado para ${ingredient.name}.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o sinônimo.')
    }
  }

  return <section className="ingredient-catalog-page">
    <header className="ingredient-catalog-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> SEU CATÁLOGO</div><h1>Ingredientes<em>.</em></h1><p>Use os ingredientes básicos já disponíveis ou cadastre nomes, marcas e sinônimos próprios.</p></div>
    </header>

    {notice && <div className="ingredient-notice" role="status"><Check size={16} />{notice}</div>}
    {error && <div className="recipe-form-error" role="alert">{error}<button type="button" onClick={() => { setLoading(true); void refresh() }}>Tentar novamente</button></div>}

    <section className="ingredient-create-section" aria-labelledby="ingredient-create-title">
      <div className="ingredient-section-heading"><span><Plus size={17} /></span><div><h2 id="ingredient-create-title">Adicionar ingrediente</h2><p>Nome e marca juntos identificam cada produto. A marca é opcional.</p></div></div>
      <form className="ingredient-create-form" onSubmit={(event) => void createIngredient(event)}>
        <label className="recipe-field">Nome<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: farinha de trigo" maxLength={80} required /></label>
        <label className="recipe-field">Marca <span>opcional</span><input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Ex.: marca do produto" maxLength={60} /></label>
        <label className="recipe-field">Categoria <span>opcional</span><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Ex.: grãos" maxLength={40} /></label>
        <label className="recipe-field ingredient-alias-field">Sinônimos <span>separe por vírgulas</span><input value={aliases} onChange={(event) => setAliases(event.target.value)} placeholder="Ex.: trigo, farinha comum" maxLength={240} /></label>
        <button className="button-primary ingredient-create-button" type="submit"><Plus size={15} /> Adicionar</button>
      </form>
    </section>

    <div className="ingredient-catalog-toolbar"><label className="recipe-search"><Search size={17} /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(40) }} placeholder="Buscar nome, marca ou sinônimo" aria-label="Buscar ingredientes" /></label><span className="recipe-results-count">{loading ? 'Carregando…' : `${visibleIngredients.length} ${visibleIngredients.length === 1 ? 'ingrediente' : 'ingredientes'}`}</span></div>

    {loading ? <div className="ingredient-empty-state">Carregando o catálogo…</div> : visibleIngredients.length ? <div className="ingredient-list">{visibleIngredients.slice(0, visibleCount).map((ingredient) => <article className="ingredient-card" key={ingredient.id}>
      <div className="ingredient-card-icon"><Leaf size={18} /></div>
      <div className="ingredient-card-content"><div className="ingredient-card-title"><h2>{ingredient.name}</h2>{ingredient.brand && <span className="ingredient-brand">{ingredient.brand}</span>}</div>
        <div className="ingredient-card-meta">{ingredient.category && <span>{ingredient.category}</span>}{ingredient.aliases.length > 0 && <span className="ingredient-aliases"><Tags size={13} />{ingredient.aliases.join(', ')}</span>}</div>
        <form className="ingredient-alias-form" onSubmit={(event) => { event.preventDefault(); void addAlias(ingredient) }}><input aria-label={`Novo sinônimo para ${ingredient.name}`} value={aliasDrafts[ingredient.id] ?? ''} onChange={(event) => setAliasDrafts((current) => ({ ...current, [ingredient.id]: event.target.value }))} placeholder="Adicionar sinônimo" maxLength={80} /><button type="submit" disabled={!aliasDrafts[ingredient.id]?.trim()}>Adicionar</button></form>
      </div>
    </article>)}</div> : <div className="ingredient-empty-state"><Leaf size={29} /><h2>{ingredients.length ? 'Nenhum ingrediente encontrado.' : 'Seu catálogo começa aqui.'}</h2><p>{ingredients.length ? 'Tente outra busca.' : 'Cadastre ingredientes para associar nomes e sinônimos nas receitas.'}</p></div>}
    {visibleCount < visibleIngredients.length && <button type="button" className="button-primary catalog-load-more" onClick={() => setVisibleCount((count) => count + 40)}>Mostrar mais ingredientes</button>}
  </section>
}
