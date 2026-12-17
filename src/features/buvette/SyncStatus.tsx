import { CloudOff, RefreshCw, Users } from 'lucide-react'
import styles from './Buvette.module.css'
import { useSalesSync } from './store'

/** Dit si les ventes sont bien arrivées au club, ou combien attendent le réseau. */
export function SyncStatus() {
  const { waiting, syncing, failed, shared } = useSalesSync()
  if (waiting > 0 && (failed || !shared)) {
    return (
      <p className={styles.sync} role="status">
        <CloudOff size={16} aria-hidden="true" /> {waiting} vente{waiting > 1 ? 's' : ''} en attente de réseau : elle{waiting > 1 ? 's partiront' : ' partira'} toute{waiting > 1 ? 's' : ''} seule{waiting > 1 ? 's' : ''}
      </p>
    )
  }
  if (failed || !shared) {
    return (
      <p className={styles.sync} role="status">
        <CloudOff size={16} aria-hidden="true" /> Sans réseau : les ventes des autres caisses peuvent manquer
      </p>
    )
  }
  return (
    <p className={styles.sync} role="status">
      {syncing && waiting > 0 ? <RefreshCw size={16} aria-hidden="true" /> : <Users size={16} aria-hidden="true" />}
      {syncing && waiting > 0 ? 'Envoi…' : 'Ventes communes à toutes les caisses'}
    </p>
  )
}
