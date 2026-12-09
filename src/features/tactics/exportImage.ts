/**
 * Image de la compo (1080 × 1350, format WhatsApp / Instagram), dessinée à partir des données
 * et non par capture d'écran : nette et fiable sur tous les téléphones.
 */
import { sortPlayers, shortName, type Lineup, type Player } from './logic'

export const IMAGE_W = 1080
export const IMAGE_H = 1350
const HEADER_H = 222
const PITCH = { x: 90, y: 232, w: 900 }
const UNIT = PITCH.w / 100 // repère du terrain : 100 × 110 unités
const MARGIN = 3

interface ExportInput {
  lineup: Lineup
  players: Player[]
  squadName: string
  logoSrc: string
}

function cssVar(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    // Logo envoyé par le président (stockage Supabase) : autorisé à être dessiné
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

const px = (x: number) => PITCH.x + x * UNIT
const py = (y: number) => PITCH.y + (MARGIN + (y / 100) * (110 - 2 * MARGIN)) * UNIT

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, font: (size: number) => string, start: number, min: number): number {
  let size = start
  ctx.font = font(size)
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 2
    ctx.font = font(size)
  }
  return size
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

function drawPitch(ctx: CanvasRenderingContext2D) {
  const h = 110 * UNIT
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(PITCH.x, PITCH.y, PITCH.w, h, 28)
  ctx.clip()
  ctx.fillStyle = '#2f8a46'
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, h)
  ctx.fillStyle = '#2a7f40'
  const inner = (110 - 2 * MARGIN) * UNIT
  for (let i = 0; i < 8; i++) ctx.fillRect(PITCH.x, PITCH.y + MARGIN * UNIT + (i * inner) / 8, PITCH.w, inner / 16)
  ctx.restore()

  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 0.45 * UNIT
  const top = PITCH.y + MARGIN * UNIT
  const bottom = PITCH.y + (110 - MARGIN) * UNIT
  const mid = PITCH.y + 55 * UNIT
  const line = (x: number, y: number, w: number, hh: number) => ctx.strokeRect(px(x), y, w * UNIT, hh)
  line(MARGIN, top, 100 - 2 * MARGIN, bottom - top)
  ctx.beginPath()
  ctx.moveTo(px(MARGIN), mid)
  ctx.lineTo(px(100 - MARGIN), mid)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(px(50), mid, 9 * UNIT, 0, Math.PI * 2)
  ctx.stroke()
  line(21, top, 58, 16 * UNIT)
  line(36, top, 28, 5.5 * UNIT)
  line(21, bottom - 16 * UNIT, 58, 16 * UNIT)
  line(36, bottom - 5.5 * UNIT, 28, 5.5 * UNIT)
  ctx.beginPath()
  ctx.arc(px(50), top + 11 * UNIT, 9 * UNIT, Math.PI * 0.2, Math.PI * 0.8)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(px(50), bottom - 11 * UNIT, 9 * UNIT, Math.PI * 1.2, Math.PI * 1.8)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  for (const y of [mid, top + 11 * UNIT, bottom - 11 * UNIT]) {
    ctx.beginPath()
    ctx.arc(px(50), y, 0.6 * UNIT, 0, Math.PI * 2)
    ctx.fill()
  }
}

export async function renderLineupImage({ lineup, players, squadName, logoSrc }: ExportInput): Promise<Blob> {
  const display = '"Barlow Condensed", "Arial Narrow", sans-serif'
  const sans = '"Inter Variable", system-ui, sans-serif'
  await Promise.all([
    document.fonts?.load(`800 40px ${display}`),
    document.fonts?.load(`650 24px ${sans}`),
  ]).catch(() => undefined)

  const ink = cssVar('--club-ink', '#181818')
  const red = cssVar('--club-red', '#FD0100')
  const strong = cssVar('--club-red-strong', '#D90000')
  const sky = cssVar('--club-sky', '#00B7F0')
  const byId = new Map(players.map((p) => [p.id, p]))

  const canvas = document.createElement('canvas')
  canvas.width = IMAGE_W
  canvas.height = IMAGE_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Ton navigateur ne permet pas de créer l’image.')

  // Fond : noir écusson, faisceau rouge en diagonale (comme les bandeaux de l'app)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, IMAGE_W, IMAGE_H)
  ctx.save()
  const beam = ctx.createLinearGradient(0, 0, 0, HEADER_H + 120)
  beam.addColorStop(0, red)
  beam.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = beam
  ctx.globalAlpha = 0.7
  ctx.beginPath()
  ctx.moveTo(840, 0)
  ctx.lineTo(1010, 0)
  ctx.lineTo(880, HEADER_H + 120)
  ctx.lineTo(710, HEADER_H + 120)
  ctx.fill()
  ctx.globalAlpha = 0.08
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(780, 0)
  ctx.lineTo(808, 0)
  ctx.lineTo(678, HEADER_H + 120)
  ctx.lineTo(650, HEADER_H + 120)
  ctx.fill()
  ctx.restore()

  // En-tête : logo, titre, équipe et formation
  const logo = await loadImage(logoSrc)
  let textX = 70
  if (logo) {
    const h = 150
    const w = (logo.naturalWidth / logo.naturalHeight) * h
    ctx.drawImage(logo, 60, 36, w, h)
    textX = 60 + w + 36
  }
  const title = (lineup.matchLabel || lineup.name).toUpperCase()
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  fitText(ctx, title, IMAGE_W - textX - 60, (s) => `800 ${s}px ${display}`, 76, 40)
  ctx.fillText(ellipsize(ctx, title, IMAGE_W - textX - 60), textX, 120)
  ctx.font = `700 34px ${display}`
  ctx.fillStyle = sky
  ctx.fillText(`${squadName} · ${lineup.formation}`.toUpperCase(), textX, 170)

  drawPitch(ctx)

  // Joueurs
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const slot of lineup.slots) {
    const player = slot.playerId ? byId.get(slot.playerId) : undefined
    const x = px(slot.x)
    const y = py(slot.y)
    const r = 4.6 * UNIT
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    if (player) {
      ctx.fillStyle = strong
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = `800 40px ${display}`
      ctx.fillText(String(player.number ?? player.name.charAt(0).toUpperCase()), x, y + 2)
      // Nom sous le pion
      ctx.font = `650 24px ${sans}`
      const name = ellipsize(ctx, shortName(player.name), 210)
      const w = ctx.measureText(name).width + 24
      ctx.fillStyle = 'rgba(18,18,18,0.85)'
      ctx.beginPath()
      ctx.roundRect(x - w / 2, y + r + 10, w, 36, 10)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillText(name, x, y + r + 29)
      if (lineup.captainId === player.id) {
        ctx.beginPath()
        ctx.arc(x + r * 0.78, y - r * 0.78, 17, 0, Math.PI * 2)
        ctx.fillStyle = '#FFD400'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = '#181818'
        ctx.stroke()
        ctx.fillStyle = '#181818'
        ctx.font = `800 22px ${display}`
        ctx.fillText('C', x + r * 0.78, y - r * 0.78 + 1)
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.16)'
      ctx.fill()
      ctx.setLineDash([10, 8])
      ctx.lineWidth = 4
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffffff'
      ctx.font = `700 26px ${display}`
      ctx.fillText(slot.role, x, y + 1)
    }
  }

  // Remplaçants
  const benchY = PITCH.y + 110 * UNIT + 44
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 32px ${display}`
  ctx.fillStyle = red
  ctx.fillText('REMPLAÇANTS', 90, benchY)
  const benchX = 90 + ctx.measureText('REMPLAÇANTS').width + 28
  const bench = sortPlayers(lineup.bench.map((id) => byId.get(id)).filter((p): p is Player => !!p))
  ctx.font = `500 26px ${sans}`
  ctx.fillStyle = '#ffffff'
  const names = bench.length ? bench.map((p) => `${p.number ?? ''} ${p.name}`.trim()) : ['—']
  // Deux lignes au plus, la seconde terminée par « … » si besoin
  const maxW = IMAGE_W - benchX - 90
  const lines: string[] = ['']
  for (const name of names) {
    const current = lines[lines.length - 1]!
    const candidate = current ? `${current}  ·  ${name}` : name
    if (ctx.measureText(candidate).width <= maxW || !current) lines[lines.length - 1] = candidate
    else if (lines.length < 2) lines.push(name)
    else {
      lines[1] = `${lines[1]}  ·  ${name}`
    }
  }
  lines.forEach((l, i) => ctx.fillText(ellipsize(ctx, l, maxW), benchX, benchY - 1 + i * 36))

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image impossible à créer.'))), 'image/png'),
  )
}

export function lineupFileName(lineup: Lineup): string {
  const slug = (lineup.matchLabel || lineup.name)
    .normalize('NFD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
  return `compo-${slug || 'fc-bogny'}.png`
}

/** Partage l'image (WhatsApp…) si le téléphone le permet, sinon la télécharge. */
export async function shareOrDownloadImage(blob: Blob, fileName: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], fileName, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    }
  }
  downloadBlob(blob, fileName)
  return 'downloaded'
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
