import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { RefreshCw, Smartphone, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { dismissBanner, readBanner, shouldShowBanner } from './banner'
import { useInstallPrompt } from './installPrompt'
import { isStandalone } from './platform'
import styles from './AppBanners.module.css'

const UPDATE_CHECK_MS = 60 * 60 * 1000

/** Bandeaux discrets au-dessus de la navigation : mise à jour de l'app, puis invitation à l'installer. */
export function AppBanners() {
  return (
    <div className={styles.dock}>
      <UpdateBanner />
      <InstallBanner />
    </div>
  )
}

function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Vérifie régulièrement si une nouvelle version a été publiée
      if (registration) setInterval(() => void registration.update(), UPDATE_CHECK_MS)
    },
  })
  if (!needRefresh) return null
  return (
    <div className={`${styles.banner} ${styles.update}`} role="status" data-dock-banner>
      <RefreshCw size={20} aria-hidden="true" />
      <span className={styles.text}>Nouvelle version disponible</span>
      <button type="button" className={styles.action} onClick={() => void updateServiceWorker(true)}>
        Recharger
      </button>
    </div>
  )
}

function InstallBanner() {
  const { pathname } = useLocation()
  const { justInstalled } = useInstallPrompt()
  const [visible, setVisible] = useState(() => !isStandalone() && shouldShowBanner(readBanner(), Date.now()))
  if (!visible || justInstalled || pathname.startsWith('/installer')) return null

  return (
    <div className={styles.banner} role="complementary" aria-label="Installer l’app" data-dock-banner>
      <Smartphone size={20} aria-hidden="true" />
      <Link to="/installer" className={styles.text}>
        Installe l’app du FCB
      </Link>
      <Link to="/installer" className={styles.action}>
        Installer
      </Link>
      <button
        type="button"
        className={styles.close}
        aria-label="Fermer (ne plus proposer pendant 30 jours)"
        onClick={() => {
          dismissBanner()
          setVisible(false)
        }}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
}
