const SMALL_WORDS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'sur', 'et', 'en', 'au', 'aux', 'lès'])

/** « Vallée de la Suippe » → « VS » ; « Marnaval SC » → « M » (les sigles du type FC, US sont ignorés). */
export function crestInitials(name: string): string {
  const words = name
    .split(/[\s/.-]+/)
    .filter((w) => w && !SMALL_WORDS.has(w.toLocaleLowerCase('fr')) && !(w.length <= 4 && w === w.toLocaleUpperCase('fr')))
  const letters = (words.length > 0 ? words : name.split(/\s+/)).slice(0, 2).map((w) => w.charAt(0).toLocaleUpperCase('fr'))
  const initials = letters.join('') || '?'
  // « VS » se lirait « versus » sur l'affiche du match
  return initials === 'VS' ? initials.charAt(0) : initials
}
