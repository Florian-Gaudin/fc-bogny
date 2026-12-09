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

/** Écusson sans fond : logo du club, écusson FFF de l'adversaire, ou ses initiales dans une silhouette. */
export function TeamCrest({ name, src, own = false, size = 72 }: TeamCrestProps) {
  const [broken, setBroken] = useState(false)
  const style = { width: size, height: size }
  const base = styles.crest
  if (own) {
    return (
      <span className={base} style={style}>
        <ClubLogo height={size} className={styles.own} alt="" />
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
    <span className={`${base} ${styles.initials}`} style={{ ...style, fontSize: Math.round(size * 0.3) }} aria-hidden="true">
      <svg className={styles.shield} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5 4 5.5v6.2c0 4.6 3.3 8.3 8 9.8 4.7-1.5 8-5.2 8-9.8V5.5l-8-3Z" />
      </svg>
      <span className={styles.letters}>{crestInitials(name)}</span>
    </span>
  )
}
