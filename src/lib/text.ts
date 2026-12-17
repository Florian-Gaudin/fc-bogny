/** Accents détachés par normalize('NFD') (U+0300 à U+036F). */
const COMBINING_MARKS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g')

/** Texte comparable : sans accents, en minuscules, ponctuation en espaces. « Léo D'ARC » → « leo d arc » */
export function plainText(text: string): string {
  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9@.+]+/g, ' ')
    .trim()
}
