import { useEffect, useId, useState, type InputHTMLAttributes } from 'react'
import { ingredientService } from '@backend/services/ingredients/ingredientService'

/** Suggest catalog names while allowing a free-text entry. */
export function IngredientNameInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const listId = useId()
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => ingredientService.list()).then((items) => {
      if (active) setNames(Array.from(new Set(items.map((item) => item.name))))
    }).catch(() => { /* Free text remains available if the catalog cannot be loaded. */ })
    return () => { active = false }
  }, [])
  return <>
    <input {...props} list={listId} />
    <datalist id={listId}>{names.map((name) => <option key={name} value={name} />)}</datalist>
  </>
}
