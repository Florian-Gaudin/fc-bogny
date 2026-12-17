import { Outlet, ScrollRestoration } from 'react-router'
import { useAutoFffSync } from '../../features/fff/useAutoFffSync'
import { AppBanners } from '../../features/install/AppBanners'
import { WelcomeDialog } from '../../features/welcome/WelcomeDialog'
import { BottomNav } from './BottomNav'
import { Header } from './Header'
import styles from './AppShell.module.css'

export function AppShell() {
  useAutoFffSync()
  return (
    <div className={styles.shell}>
      <a href="#contenu" className={styles.skip} onClick={(e) => {
        e.preventDefault()
        document.getElementById('contenu')?.focus()
      }}>
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <AppBanners />
      <BottomNav />
      <WelcomeDialog />
      <ScrollRestoration />
    </div>
  )
}
