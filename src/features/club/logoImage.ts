import { dominantColors } from '../../lib/color'

export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_INPUT_BYTES = 15 * 1024 * 1024
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024
const MAX_SIDE = 720
const MIN_SIDE = 96

export interface PreparedLogo {
  blob: Blob
  previewUrl: string
  /** Couleurs vives dominantes, pour proposer une palette. */
  colors: string[]
}

export class LogoError extends Error {}

export function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new LogoError('Cette image est illisible. Essaie un fichier PNG ou JPG.'))
    }
    img.src = url
  })
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Prépare le logo choisi : vérifie le format, le réduit (720 px au plus, l'app ne l'affiche pas plus grand
 * à l'écran), garde la transparence, et relève ses couleurs dominantes.
 */
export async function prepareLogo(file: File): Promise<PreparedLogo> {
  if (!LOGO_TYPES.includes(file.type)) throw new LogoError('Format non pris en charge : choisis une image PNG, JPG ou WebP.')
  if (file.size > MAX_INPUT_BYTES) throw new LogoError('Image trop lourde (15 Mo au plus).')
  const img = await loadImage(file)
  if (Math.min(img.naturalWidth, img.naturalHeight) < MIN_SIDE) {
    throw new LogoError(`Image trop petite : au moins ${MIN_SIDE} pixels de côté pour rester nette.`)
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new LogoError('Ton navigateur ne permet pas de préparer l’image.')
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  // WebP garde la transparence et pèse peu ; à défaut (anciens Safari), PNG
  let blob = await toBlob(canvas, 'image/webp', 0.92)
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/png')
  if (!blob) throw new LogoError('Impossible de préparer l’image.')
  if (blob.size > MAX_OUTPUT_BYTES) throw new LogoError('Image trop détaillée : même réduite, elle dépasse 2 Mo.')

  // Couleurs : sur une vignette, c'est largement suffisant
  const small = document.createElement('canvas')
  small.width = 96
  small.height = Math.max(1, Math.round((96 * canvas.height) / canvas.width))
  const sctx = small.getContext('2d')
  sctx?.drawImage(canvas, 0, 0, small.width, small.height)
  const colors = sctx ? dominantColors(sctx.getImageData(0, 0, small.width, small.height).data) : []

  return { blob, previewUrl: URL.createObjectURL(blob), colors }
}
