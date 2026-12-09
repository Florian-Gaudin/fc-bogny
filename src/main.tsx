import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import './theme.css'
import './styles/base.css'
import { App } from './App'
import { applyClubTheme, readCachedIdentity } from './features/club/api'
import { recordVisit } from './features/install/banner'
import { listenForInstallPrompt } from './features/install/installPrompt'

// Avant le premier affichage : le navigateur n'envoie la proposition d'installation qu'une fois
listenForInstallPrompt()
recordVisit()
// Couleurs du club connues : appliquées avant le premier affichage (pas de clignotement)
applyClubTheme(readCachedIdentity()?.colors)

const root = document.getElementById('root')
if (!root) throw new Error('Élément #root introuvable')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
