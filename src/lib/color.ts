/**
 * Couleurs du club : contrastes WCAG, variantes lisibles et thème appliqué à l'app.
 * Logique pure, testée.
 */

export interface ClubColors {
  /** Rouge club : décor, grandes surfaces. */
  primary: string
  /** Bleu ciel : accents, texte noir dessus. */
  secondary: string
  /** Noir écusson : bandeaux sombres, texte. */
  accent: string
}

export const DEFAULT_COLORS: ClubColors = { primary: '#FD0100', secondary: '#00B7F0', accent: '#181818' }

const HEX = /^#[0-9a-f]{6}$/i

export function isHex(value: string): boolean {
  return HEX.test(value)
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const part = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase()
}

/** Luminance relative (WCAG 2.x). */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Rapport de contraste entre deux couleurs (1 à 21). AA texte courant : 4,5. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** Mélange de deux couleurs : t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return rgbToHex(ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t)
}

/** Assombrit la couleur jusqu'à atteindre le contraste voulu avec `against` (blanc par défaut). */
export function darkenForContrast(hex: string, min = 4.5, against = '#FFFFFF'): string {
  for (let t = 0; t <= 1; t += 0.02) {
    const c = mix(hex, '#000000', t)
    if (contrast(c, against) >= min) return c
  }
  return '#000000'
}

/** Variables CSS du thème (voir theme.css). Couleurs d'origine : aucune surcharge. */
export function themeVariables(colors: ClubColors): Record<string, string> | null {
  const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase()
  if (same(colors.primary, DEFAULT_COLORS.primary) && same(colors.secondary, DEFAULT_COLORS.secondary) && same(colors.accent, DEFAULT_COLORS.accent)) {
    return null
  }
  const strong = darkenForContrast(colors.primary, 4.5)
  return {
    '--club-red': colors.primary,
    '--club-red-strong': strong,
    '--club-red-deep': darkenForContrast(strong, 7),
    '--club-sky': colors.secondary,
    '--club-ink': colors.accent,
  }
}

export interface ColorWarning {
  field: keyof ClubColors
  message: string
}

/** Points de lisibilité à signaler avant d'enregistrer. */
export function colorWarnings(colors: ClubColors): ColorWarning[] {
  const warnings: ColorWarning[] = []
  if (contrast(colors.secondary, '#181818') < 4.5) {
    warnings.push({ field: 'secondary', message: 'Trop sombre : le texte noir posé dessus (onglets, badges) sera difficile à lire.' })
  }
  if (contrast(colors.accent, '#FFFFFF') < 7) {
    warnings.push({ field: 'accent', message: 'Trop claire : le texte blanc des bandeaux sombres sera difficile à lire. Choisis une couleur très foncée.' })
  }
  if (contrast(colors.primary, colors.accent) < 1.6) {
    warnings.push({ field: 'primary', message: 'Trop proche de la couleur sombre : le faisceau du bandeau ne se verra presque pas.' })
  }
  return warnings
}

/* ---------- Couleurs dominantes d'un logo ---------- */

function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

function distance(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/**
 * Couleurs vives dominantes des pixels d'une image (RGBA), de la plus présente à la moins présente.
 * Le blanc, le noir et les gris (contours, fond) sont ignorés : on les propose à part.
 */
export function dominantColors(pixels: Uint8ClampedArray, max = 4): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [r, g, b, a] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!, pixels[i + 3]!]
    if (a < 200) continue
    if (saturation(r, g, b) < 0.35 || Math.max(r, g, b) < 60) continue
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    bucket.n++
    bucket.r += r
    bucket.g += g
    bucket.b += b
    buckets.set(key, bucket)
  }
  const sorted = [...buckets.values()].sort((x, y) => y.n - x.n).map((bk) => [bk.r / bk.n, bk.g / bk.n, bk.b / bk.n] as [number, number, number])
  const picked: [number, number, number][] = []
  for (const c of sorted) {
    if (picked.every((p) => distance(p, c) > 80)) picked.push(c)
    if (picked.length === max) break
  }
  return picked.map(([r, g, b]) => rgbToHex(r, g, b))
}
