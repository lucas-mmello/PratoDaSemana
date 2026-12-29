import { IngredientNameInput } from '../shared/components/IngredientNameInput'
import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { PantryItem } from '@backend/models'
import { pantryService } from '@backend/services/pantry/pantryService'
import { UNIT_DEFINITIONS } from '@backend/services/ingredients/units'

export function PantryPage() {
  const [items, setItems] = useState<PantryItem[]>([]); const [error, setError] = useState('')
  async function refresh() { try { setItems(await pantryService.list()) } catch { setError('Não foi possível carregar a despensa.') } }
  useEffect(() => { void refresh() }, [])
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    try { await pantryService.add({ ingredientName: String(form.get('name')), brand: String(form.get('brand') || '') || undefined, quantity: Number(form.get('quantity')), unit: String(form.get('unit')) }); event.currentTarget.reset(); setError(''); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o ingrediente.') }
  }
  return <section className="feature-page"><header className="feature-heading"><div className="eyebrow">O QUE VOCÊ TEM</div><h1>Despensa<em>.</em></h1><p>Adicione quantidades; ingredientes da mesma marca e unidade compatível são consolidados.</p></header>{error && <p role="alert" className="feature-error">{error}</p>}<form className="feature-form" onSubmit={(event) => void add(event)}><label>Ingrediente<IngredientNameInput required name="name" placeholder="Ex.: Farinha de trigo" /></label><label>Marca (opcional)<input name="brand" placeholder="Ex.: Marca" /></label><label>Quantidade<input required name="quantity" type="number" min="0.001" step="any" /></label><label>Unidade<select name="unit" defaultValue="g">{UNIT_DEFINITIONS.map((unit) => <option key={unit.code} value={unit.code}>{unit.label}</option>)}</select></label><button className="button-primary"><Plus size={15} /> Adicionar</button></form><div className="feature-list">{items.length ? items.map((item) => <article className="feature-row" key={item.id}><div><strong>{item.ingredientName}</strong>{item.brand && <small>{item.brand}</small>}</div><b>{item.quantity} {item.unit}</b><button aria-label={`Remover ${item.ingredientName}`} onClick={async () => { await pantryService.remove(item.id); await refresh() }}><Trash2 size={15} /></button></article>) : <p className="feature-empty">Sua despensa está vazia. Adicione os ingredientes que já tem em casa.</p>}</div></section>
}
