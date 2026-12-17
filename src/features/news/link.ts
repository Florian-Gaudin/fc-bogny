const PARAM = 'actu'

/**
 * Adresse d'une actu à partager. Sans « # » : Facebook coupe tout ce qui suit ce signe
 * et le lien ouvrirait l'accueil. openSharedLink() fait la bascule à l'arrivée.
 */
export function newsLink(id: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}?${PARAM}=${id}`
}

/** Page de l'app demandée par un lien partagé (« ?actu=… »), ou null. */
export function sharedPath(search: string): string | null {
  const id = new URLSearchParams(search).get(PARAM)
  return id && /^[0-9a-f-]{36}$/i.test(id) ? `/actus/${id}` : null
}

/** À appeler avant la création du routeur. */
export function openSharedLink(): void {
  const path = sharedPath(window.location.search)
  if (path) window.history.replaceState(null, '', `${import.meta.env.BASE_URL}#${path}`)
}
