/**
 * Image d'une actu pour les réseaux sociaux, dessinée aux couleurs du club.
 * Publication : 1080 × 1350 (Facebook, Instagram). Story : 1080 × 1920.
 */
import { CATEGORY_LABELS, eventLine, type News } from './logic'

export type SocialFormat = 'publication' | 'story'
/** Habillée : photo et titre. Seule : l'affiche telle quelle, quand elle contient déjà le texte. */
export type SocialStyle = 'habillee' | 'seule'

const W = 1080
const HEIGHT: Record<SocialFormat, number> = { publication: 1350, story: 1920 }

function cssVar(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function load(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** `focus` : partie gardée d'une image trop large, de 0 (gauche) à 1 (droite). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, focus = 0.5) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(img, (img.naturalWidth - sw) * focus, (img.naturalHeight - sh) / 3, sw, sh, x, y, w, h)
}

function contain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

/** Coupe un texte en lignes qui tiennent dans la largeur. */
export function wrap(measure: (s: string) => number, text: string, max: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && measure(next) > max) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

interface Input {
  news: News
  imageUrl: string | null
  logoSrc: string
  clubName: string
  format: SocialFormat
  style: SocialStyle
  focus: number
}

export async function renderSocialImage({ news, imageUrl, logoSrc, clubName, format, style, focus }: Input): Promise<Blob> {
  const H = HEIGHT[format]
  const [photo, logo] = await Promise.all([imageUrl ? load(imageUrl) : null, load(logoSrc)])
  await Promise.all(['600 40px', '700 40px', '800 40px'].map((f) => document.fonts?.load(`${f} "Barlow Condensed"`)))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image impossible')
  const ink = cssVar('--club-ink', '#181818')
  const red = cssVar('--club-red', '#fd0100')
  const sky = cssVar('--club-sky', '#00b7f0')
  const font = (weight: number, size: number) => `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`

  ctx.fillStyle = ink
  ctx.fillRect(0, 0, W, H)

  if (style === 'seule' && photo) {
    // Fond : la même image, agrandie et assombrie, pour remplir le format
    ctx.filter = 'blur(40px) brightness(0.5)'
    cover(ctx, photo, -60, -60, W + 120, H + 120)
    ctx.filter = 'none'
    contain(ctx, photo, W, H)
  } else {
    // Titre d'abord mesuré : la photo prend la place restante
    const title = news.title.toUpperCase()
    let size = 112
    let lines: string[]
    do {
      ctx.font = font(800, size)
      lines = wrap((s) => ctx.measureText(s).width, title, W - 128)
      size -= 4
    } while (lines.length > 4 && size > 60)
    size += 4
    const event = eventLine(news)
    const safe = format === 'story' ? 220 : 64
    const textH = lines.length * size * 0.95 + (event ? 70 : 0) + 70
    const split = H - safe - textH - 90

    if (photo) cover(ctx, photo, 0, 0, W, split + 70, focus)
    else {
      ctx.fillStyle = red
      ctx.fillRect(0, 0, W, split + 70)
      if (logo) {
        const h = Math.min(split * 0.6, 620)
        ctx.drawImage(logo, (W - (h * logo.naturalWidth) / logo.naturalHeight) / 2, (split - h) / 2, (h * logo.naturalWidth) / logo.naturalHeight, h)
      }
    }
    // Panneau noir à coupe oblique, souligné de la bande rouge de l'écusson
    ctx.fillStyle = red
    ctx.beginPath()
    ctx.moveTo(0, split + 34)
    ctx.lineTo(W, split - 56)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.fill()
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.moveTo(0, split + 54)
    ctx.lineTo(W, split - 36)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.fill()

    ctx.textBaseline = 'alphabetic'
    let y = split + 108
    ctx.font = font(700, 40)
    const label = CATEGORY_LABELS[news.category].toUpperCase()
    const lw = ctx.measureText(label).width + 44
    ctx.fillStyle = sky
    ctx.beginPath()
    ctx.roundRect(64, y - 42, lw, 58, 29)
    ctx.fill()
    ctx.fillStyle = ink
    ctx.fillText(label, 86, y)
    y += 22
    ctx.fillStyle = '#ffffff'
    ctx.font = font(800, size)
    for (const l of lines) {
      y += size * 0.95
      ctx.fillText(l, 64, y)
    }
    if (event) {
      ctx.fillStyle = sky
      let es = 48
      do {
        ctx.font = font(700, es)
        es -= 2
      } while (ctx.measureText(event).width > W - 128 && es > 28)
      ctx.fillText(event.charAt(0).toUpperCase() + event.slice(1), 64, y + 66)
    }

    // Écusson et nom du club, en haut à gauche de la photo
    if (logo && photo) {
      const h = 150
      const top = format === 'story' ? 200 : 48
      ctx.shadowColor = 'rgba(0,0,0,0.55)'
      ctx.shadowBlur = 24
      ctx.drawImage(logo, 56, top, (h * logo.naturalWidth) / logo.naturalHeight, h)
      ctx.fillStyle = '#ffffff'
      ctx.font = font(800, 50)
      ctx.fillText(clubName.toUpperCase(), 56 + (h * logo.naturalWidth) / logo.naturalHeight + 26, top + 92)
      ctx.shadowBlur = 0
    }
  }

  if (news.isExample) {
    ctx.save()
    ctx.translate(W - 30, 60)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-190, -38, 190, 54)
    ctx.fillStyle = ink
    ctx.font = font(800, 38)
    ctx.fillText('EXEMPLE', -164, 2)
    ctx.restore()
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  if (!blob) throw new Error('Image impossible')
  return blob
}
