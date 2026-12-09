import { useState } from 'react'
import { ClubLogo } from './ClubLogo'
import { crestInitials } from './crest'
import styles from './TeamCrest.module.css'

interface TeamCrestProps {
  name: string
  /** Écusson de l'adversaire (adresse https) ; absent : initiales. */
  src?: string | null
  /** Écusson du club (logo des réglages). */
  own?: boolean
  size?: number
}

/** Écusson rond : logo du club, écusson FFF de l'adversaire, ou ses initiales. */
export function TeamCrest({ name, src, own = false, size = 72 }: TeamCrestProps) {
  const [broken, setBroken] = useState(false)
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) }
  // Petit format (listes) : ombre discrète
  const base = size < 48 ? `${styles.crest} ${styles.small}` : styles.crest
  if (own) {
    return (
      <span className={base} style={style}>
        {/* Logo complet dès 64 px (en dessous, ClubLogo passe à l'écusson simplifié) */}
        <ClubLogo height={Math.max(64, Math.round(size * 0.88))} alt="" />
      </span>
    )
  }
  if (src && !broken) {
    return (
      <span className={base} style={style}>
        <img
          src={src}
          alt=""
          className={styles.img}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      </span>
    )
  }
  // Initiales dans une silhouette d'écusson (deux lettres seules se liraient « VS »)
  return (
    <span className={`${base} ${styles.initials}`} style={{ ...style, fontSize: Math.round(size * 0.24) }} aria-hidden="true">
      <svg className={styles.shield} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5 4 5.5v6.2c0 4.6 3.3 8.3 8 9.8 4.7-1.5 8-5.2 8-9.8V5.5l-8-3Z" />
      </svg>
      <span className={styles.letters}>{crestInitials(name)}</span>
    </span>
  )
}
