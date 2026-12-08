/** Texte du lieu sans répétition : « Stade X — Stade X, 08120 … » devient « Stade X, 08120 … ». */
export function venueLabel(name: string | null, address: string | null): string | null {
  if (name && address) {
    return address.toLocaleLowerCase('fr').includes(name.toLocaleLowerCase('fr')) ? address : `${name} — ${address}`
  }
  return name ?? address
}
