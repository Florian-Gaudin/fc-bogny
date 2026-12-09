import { create } from 'qrcode'

/** Tracé SVG d'un QR code (un carré par module noir), avec sa taille en modules. */
export function qrPath(text: string): { size: number; path: string } {
  const { modules } = create(text, { errorCorrectionLevel: 'M' })
  const parts: string[] = []
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) parts.push(`M${x} ${y}h1v1h-1z`)
    }
  }
  return { size: modules.size, path: parts.join('') }
}
