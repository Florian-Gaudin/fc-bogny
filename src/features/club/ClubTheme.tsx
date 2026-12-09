import { useEffect } from 'react'
import { applyClubTheme, useClubIdentity } from './api'
import { useThemePreview } from './themePreview'

/** Applique à toute l'app les couleurs du club (ou celles en cours d'essai). */
export function ClubTheme() {
  const { colors } = useClubIdentity()
  const preview = useThemePreview()
  const active = preview ?? colors
  useEffect(() => {
    applyClubTheme(active)
  }, [active.primary, active.secondary, active.accent]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
