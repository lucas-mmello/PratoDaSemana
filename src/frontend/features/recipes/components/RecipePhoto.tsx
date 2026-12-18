import { useEffect, useState } from 'react'
import { recipeController } from '@backend/controllers/RecipeController'

const placeholderImages = [
  '/recipe-placeholders/bowl.svg',
  '/recipe-placeholders/salad.svg',
  '/recipe-placeholders/pasta.svg',
  '/recipe-placeholders/soup.svg'
]

function choosePlaceholder(id: string): string {
  const hash = Array.from(id).reduce((value, character) => value + character.charCodeAt(0), 0)
  return placeholderImages[hash % placeholderImages.length]
}

export function RecipePhoto({ recipeId, name, className = '' }: { recipeId: string; name: string; className?: string }) {
  const [source, setSource] = useState<string>()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    let objectUrl: string | undefined
    setLoading(true)
    recipeController.loadImage(recipeId)
      .then((image) => {
        if (!alive) return
        if (image) {
          objectUrl = URL.createObjectURL(image)
          setSource(objectUrl)
        } else setSource(choosePlaceholder(recipeId))
      })
      .catch(() => { if (alive) setSource(choosePlaceholder(recipeId)) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [recipeId])

  if (loading) return <div className={`recipe-photo-loading ${className}`} aria-label={`Carregando imagem de ${name}`}><span className="recipe-photo-shimmer" /></div>
  return <img className={`recipe-photo ${className}`} src={source ?? choosePlaceholder(recipeId)} alt={source === choosePlaceholder(recipeId) ? `Ilustração de comida para ${name}` : name} loading="lazy" />
}
