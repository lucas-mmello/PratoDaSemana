import { useEffect, useState } from 'react'
import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { formatImageSize, optimizeRecipeImage, RecipeImageError, type OptimizedRecipeImage } from '@backend/services/recipes/recipeImageService'

interface RecipeImagePickerProps {
  image: Blob | null
  onChange: (image: OptimizedRecipeImage | null) => void
}

export function RecipeImagePicker({ image, onChange }: RecipeImagePickerProps) {
  const [previewUrl, setPreviewUrl] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!image) { setPreviewUrl(undefined); return }
    const url = URL.createObjectURL(image)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  async function handleFile(file?: File) {
    if (!file) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const optimized = await optimizeRecipeImage(file)
      onChange(optimized)
      setMessage(`${formatImageSize(optimized.originalByteSize)} → ${formatImageSize(optimized.byteSize)} · WebP otimizado`)
    } catch (cause) {
      setError(cause instanceof RecipeImageError ? cause.message : 'Não foi possível preparar a imagem. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="recipe-image-picker" aria-label="Foto da receita">
    <div className="recipe-image-picker-heading"><ImagePlus size={18} /><div><strong>Foto da receita</strong><span>Opcional · JPG, PNG ou WebP · até 10 MiB</span></div></div>
    {previewUrl ? <div className="recipe-image-preview"><img src={previewUrl} alt="Prévia da imagem da receita" /><button type="button" className="recipe-image-remove" aria-label="Remover foto" onClick={() => { onChange(null); setMessage(''); setError('') }} disabled={busy}><Trash2 size={16} /> Remover</button></div> : <label className={`recipe-image-drop${busy ? ' is-busy' : ''}`}>
      {busy ? <LoaderCircle size={24} className="recipe-image-spinner" /> : <ImagePlus size={24} />}
      <span>{busy ? 'Otimizando imagem no dispositivo…' : 'Escolher foto'}</span>
      <small>Ela será reduzida e convertida para WebP localmente.</small>
      <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={busy} onChange={(event) => { void handleFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
    </label>}
    {message && <p className="recipe-image-message" role="status">{message}</p>}
    {error && <p className="recipe-image-error" role="alert">{error}</p>}
  </section>
}
