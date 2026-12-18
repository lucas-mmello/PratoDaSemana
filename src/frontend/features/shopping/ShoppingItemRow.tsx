import { useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import type { ShoppingItem } from '@backend/models'
import { shoppingService } from '@backend/services/shopping/shoppingService'
import { UNIT_DEFINITIONS } from '@backend/services/ingredients/units'

export function ShoppingItemRow({ item, onChange }: { item: ShoppingItem; onChange: () => Promise<void> }) {
  const [editing, setEditing] = useState(false); const [error, setError] = useState('')
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    try {
      await shoppingService.updateItem(item.id, { ingredientName: String(form.get('name')), quantity: form.get('quantity') ? Number(form.get('quantity')) : undefined, unit: String(form.get('unit')) || undefined })
      setEditing(false); setError(''); await onChange()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o item.') }
  }
  return <article className={`feature-row${item.checked ? ' is-checked' : ''}`}>
    {editing ? <form className="feature-form shopping-edit-form" onSubmit={(event) => void save(event)}><label>Nome<input name="name" required defaultValue={item.ingredientName} /></label><label>Quantidade<input name="quantity" type="number" min="0.001" step="any" defaultValue={item.quantity ?? ''} /></label><label>Unidade<select name="unit" defaultValue={item.unit ?? ''}><option value="">Sem unidade</option>{UNIT_DEFINITIONS.map((unit) => <option key={unit.code} value={unit.code}>{unit.label}</option>)}</select></label><button className="button-primary">Salvar</button><button type="button" onClick={() => setEditing(false)}>Cancelar</button>{error && <span role="alert">{error}</span>}</form> : <>
      <label className="shopping-item-label"><input type="checkbox" checked={item.checked} onChange={async (event) => { await shoppingService.updateItem(item.id, { checked: event.target.checked }); await onChange() }} /><span>{item.ingredientName}{item.quantity !== undefined && <small>{item.quantity} {item.unit}</small>}</span></label>
      <button aria-label={`Editar ${item.ingredientName}`} onClick={() => setEditing(true)}><Pencil size={15} /></button><button aria-label={`Remover ${item.ingredientName}`} onClick={async () => { await shoppingService.deleteItem(item.id); await onChange() }}><Trash2 size={15} /></button>
    </>}
  </article>
}
