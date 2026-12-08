/** Traduit une erreur technique en message compréhensible par tout le monde. */
export function friendlyError(error: unknown): string {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  if (!online) return 'Pas de connexion Internet. Les infos s’afficheront dès que le réseau revient.'

  const message = error instanceof Error ? error.message : String(error ?? '')
  if (/failed to fetch|network|load failed|timeout/i.test(message)) {
    return 'Le serveur ne répond pas. Vérifie ta connexion et réessaie.'
  }
  if (/jwt|permission|not authorized|row-level security|401|403/i.test(message)) {
    return 'Tu n’as pas accès à cette information.'
  }
  return 'Un souci est survenu. Réessaie dans un instant.'
}
