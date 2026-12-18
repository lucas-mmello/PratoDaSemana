import { useCallback, useEffect, useMemo, useState } from 'react'
import { Archive, Clock3, Heart, Leaf, Plus, Search, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Recipe } from '@backend/models'
import { normalizeText } from '@shared/utils/normalizeText'
import { RecipeCardSkeleton } from '../shared/components/LoadingSkeletons'
import { RecipePhoto } from './components/RecipePhoto'
import { recipeController } from '@backend/controllers/RecipeController'

export function RecipeCatalogPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadRecipes = useCallback(async () => {
    setError('')
    try { setRecipes(await recipeController.list()) }
    catch { setError('Não foi possível carregar suas receitas.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void loadRecipes() }, [loadRecipes])

  const visibleRecipes = useMemo(() => {
    const term = normalizeText(query)
    return recipes.filter((recipe) => (!favoritesOnly || recipe.favorite) && (!term || normalizeText(`${recipe.name} ${recipe.description ?? ''} ${recipe.category ?? ''} ${recipe.ingredients.map((item) => item.ingredientName).join(' ')}`).includes(term)))
  }, [recipes, query, favoritesOnly])

  async function toggleFavorite(recipe: Recipe) {
    await recipeController.toggleFavorite(recipe.id)
    await loadRecipes()
  }

  async function archiveRecipe(recipe: Recipe) {
    if (!window.confirm(`Arquivar “${recipe.name}”? Ela deixa de aparecer no catálogo, mas continua preservada em refeições e no histórico.`)) return
    await recipeController.archive(recipe.id)
    await loadRecipes()
  }

  return <section className="recipe-catalog-page">
    <header className="recipe-catalog-heading"><div><div className="eyebrow"><span className="eyebrow-line" />SEU REPERTÓRIO</div><h1>Receitas <em>queridas.</em></h1><p>Suas ideias gostosas, guardadas e prontas para voltar à mesa.</p></div><div className="recipe-catalog-actions"><Link to="/ingredientes" className="ingredient-catalog-link"><Leaf size={15} /> Ingredientes</Link><Link to="/receitas/nova" className="button-primary"><Plus size={16} /> Nova receita</Link></div></header>
    <div className="recipe-catalog-toolbar"><label className="recipe-search"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar receita ou ingrediente" aria-label="Buscar receitas" /></label><button type="button" className={`recipe-favorites-filter${favoritesOnly ? ' active' : ''}`} onClick={() => setFavoritesOnly((value) => !value)}><Heart size={15} fill={favoritesOnly ? 'currentColor' : 'none'} /> Favoritas</button><span className="recipe-results-count">{loading ? 'Carregando…' : `${visibleRecipes.length} ${visibleRecipes.length === 1 ? 'receita' : 'receitas'}`}</span></div>
    {error && <p className="recipe-form-error" role="alert">{error} <button type="button" onClick={() => { setLoading(true); void loadRecipes() }}>Tentar novamente</button></p>}
    {loading ? <div className="recipe-card-grid" aria-label="Carregando receitas">{Array.from({ length: 6 }, (_, index) => <RecipeCardSkeleton key={index} />)}</div> : visibleRecipes.length ? <div className="recipe-card-grid">{visibleRecipes.map((recipe) => <article className="recipe-card" key={recipe.id}><Link to={`/receitas/${recipe.id}`} className="recipe-card-image-link" aria-label={`Editar receita ${recipe.name}`}><RecipePhoto recipeId={recipe.id} name={recipe.name} className="recipe-card-photo" /></Link><div className="recipe-card-body"><div className="recipe-card-title-row"><Link to={`/receitas/${recipe.id}`}><h2>{recipe.name}</h2></Link><button type="button" className={`recipe-favorite-button${recipe.favorite ? ' is-favorite' : ''}`} aria-label={recipe.favorite ? `Remover ${recipe.name} das favoritas` : `Adicionar ${recipe.name} às favoritas`} onClick={() => { void toggleFavorite(recipe) }}><Heart size={17} fill={recipe.favorite ? 'currentColor' : 'none'} /></button></div>{recipe.description && <p className="recipe-card-description">{recipe.description}</p>}<div className="recipe-card-meta">{recipe.prepTimeMinutes && <span><Clock3 size={13} /> {recipe.prepTimeMinutes} min</span>}<span><Users size={13} /> {recipe.servings} {recipe.servings === 1 ? 'porção' : 'porções'}</span>{recipe.category && <span className="recipe-card-category">{recipe.category}</span>}</div><div className="recipe-card-bottom"><span>{recipe.ingredients.length} {recipe.ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}</span><button type="button" onClick={() => { void archiveRecipe(recipe) }} aria-label={`Arquivar ${recipe.name}`} title="Arquivar receita"><Archive size={15} /></button></div></div></article>)}</div> : <div className="recipe-empty-state"><img src="/illustrations/empty-recipes.svg" alt="" /><h2>{recipes.length ? 'Nada por aqui com esse filtro.' : 'Sua próxima receita começa aqui.'}</h2><p>{recipes.length ? 'Experimente outra busca ou tire o filtro de favoritas.' : 'Adicione uma receita para começar seu repertório. As fotos são opcionais.'}</p>{recipes.length ? <button type="button" className="recipe-favorites-filter" onClick={() => { setQuery(''); setFavoritesOnly(false) }}>Limpar filtros</button> : <Link to="/receitas/nova" className="button-primary"><Plus size={16} /> Adicionar primeira receita</Link>}</div>}
  </section>
}
