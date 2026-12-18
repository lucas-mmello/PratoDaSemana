export const RECIPE_IMAGE_RULES = {
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  acceptedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  maxInputBytes: 10 * 1024 * 1024,
  maxDimension: 1200,
  maxOutputBytes: 300 * 1024
} as const

export interface OptimizedRecipeImage {
  blob: Blob
  mimeType: 'image/webp'
  width: number
  height: number
  byteSize: number
  originalByteSize: number
  reachedTarget: boolean
}

export class RecipeImageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RecipeImageError'
  }
}

function isAcceptedImage(file: File): boolean {
  const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`
  return (RECIPE_IMAGE_RULES.acceptedTypes as readonly string[]).includes(file.type.toLowerCase())
    || (RECIPE_IMAGE_RULES.acceptedExtensions as readonly string[]).includes(extension)
}

async function decodeImage(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap !== 'function') throw new RecipeImageError('Este navegador não consegue preparar imagens. Atualize o navegador e tente novamente.')
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new RecipeImageError('Não foi possível abrir esta imagem. Escolha outro arquivo JPG, PNG ou WebP.')
  }
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new RecipeImageError('Não foi possível otimizar a imagem. Tente outro arquivo.'))
      if (blob.type !== 'image/webp') return reject(new RecipeImageError('Este navegador não suporta a conversão para WebP. Atualize o navegador e tente novamente.'))
      resolve(blob)
    }, 'image/webp', quality)
  })
}

/** Decodes, downsizes and encodes a user-selected photo locally. The source file is never uploaded or retained. */
export async function optimizeRecipeImage(file: File): Promise<OptimizedRecipeImage> {
  if (!isAcceptedImage(file)) throw new RecipeImageError('Use uma imagem JPG, JPEG, PNG ou WebP.')
  if (file.size === 0) throw new RecipeImageError('O arquivo está vazio. Escolha outra imagem.')
  if (file.size > RECIPE_IMAGE_RULES.maxInputBytes) throw new RecipeImageError('A imagem original deve ter até 10 MiB. Reduza o arquivo e tente novamente.')

  const bitmap = await decodeImage(file)
  try {
    const scale = Math.min(1, RECIPE_IMAGE_RULES.maxDimension / Math.max(bitmap.width, bitmap.height))
    let width = Math.max(1, Math.round(bitmap.width * scale))
    let height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { alpha: true })
    if (!context) throw new RecipeImageError('Não foi possível preparar a imagem neste dispositivo.')

    let best: { blob: Blob; width: number; height: number } | undefined
    const dimensionPasses = [1, 0.9, 0.8, 0.7]
    const qualities = [0.84, 0.78, 0.72, 0.66, 0.6]
    for (const dimensionScale of dimensionPasses) {
      width = Math.max(1, Math.round(bitmap.width * scale * dimensionScale))
      height = Math.max(1, Math.round(bitmap.height * scale * dimensionScale))
      canvas.width = width
      canvas.height = height
      context.clearRect(0, 0, width, height)
      context.drawImage(bitmap, 0, 0, width, height)

      for (const quality of qualities) {
        const blob = await canvasBlob(canvas, quality)
        if (!best || blob.size < best.blob.size) best = { blob, width, height }
        if (blob.size <= RECIPE_IMAGE_RULES.maxOutputBytes) {
          return { blob, mimeType: 'image/webp', width, height, byteSize: blob.size, originalByteSize: file.size, reachedTarget: true }
        }
      }
    }

    if (!best || best.blob.size > RECIPE_IMAGE_RULES.maxOutputBytes) {
      throw new RecipeImageError('Não foi possível reduzir esta foto a 300 KB mantendo uma qualidade adequada. Escolha uma imagem menor ou reduza o tamanho antes de enviar.')
    }
    return { ...best, mimeType: 'image/webp', byteSize: best.blob.size, originalByteSize: file.size, reachedTarget: true }
  } finally {
    bitmap.close()
  }
}

export function formatImageSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}
