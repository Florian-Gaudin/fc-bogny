import type { PointerEvent } from 'react'
import { CircleCheck, Clock } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { QrCode } from '../../components/QrCode'
import { seasonFor } from '../../lib/season'
import { ROLE_LABELS, displayName, initials } from '../auth/roles'
import { useClubIdentity } from '../club/api'
import type { MyCard } from './cache'
import { cardStatus, formatMemberNumber } from './logic'
import styles from './MemberCard.module.css'

const STATUS_LABELS = { valide: 'Membre valide', 'a-valider': 'À valider par un dirigeant', 'a-renouveler': 'À renouveler' } as const

/** La carte : identité du club, photo, nom, numéro et QR code. Le reflet bouge : une capture d'écran se repère. */
export function MemberCard({ card, now, qrValue, onQr }: { card: MyCard; now: Date; qrValue: string; onQr: () => void }) {
  const club = useClubIdentity()
  const status = cardStatus(card.validSeason, now)
  const names = { first_name: card.firstName, last_name: card.lastName }

  function shine(e: PointerEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--shine', `${Math.round(100 - ((e.clientX - box.left) / box.width) * 100)}%`)
  }

  return (
    <article className={styles.card} onPointerMove={shine} aria-label={`Carte de ${displayName(names)}`}>
      <header className={styles.top}>
        <ClubLogo height={84} alt="" className={styles.logo} />
        <div className={styles.club}>
          <p className={styles.clubName}>{club.name}</p>
          <p className={styles.kind}>{card.role === 'supporter' ? 'Carte supporter' : 'Carte de membre'}</p>
        </div>
      </header>

      <div className={styles.person}>
        <span className={styles.photo}>{card.photo ? <img src={card.photo} alt="" /> : initials(names)}</span>
        <p className={styles.name}>
          {card.firstName} <span className={styles.lastName}>{card.lastName}</span>
        </p>
        <p className={styles.role}>{ROLE_LABELS[card.role]}</p>
      </div>

      <div className={styles.bottom}>
        <button type="button" className={styles.qrButton} onClick={onQr} aria-label="Agrandir le QR code">
          <QrCode value={qrValue} label="QR code de la carte" className={styles.qr} />
        </button>
        <dl className={styles.facts}>
          <div>
            <dt>Carte n°</dt>
            <dd className="num">{formatMemberNumber(card.memberNumber)}</dd>
          </div>
          <div>
            <dt>Saison</dt>
            <dd className="num">{card.validSeason ?? seasonFor(now)}</dd>
          </div>
        </dl>
      </div>

      <p className={`${styles.status} ${status === 'valide' ? styles.ok : styles.pending}`}>
        {status === 'valide' ? <CircleCheck size={20} aria-hidden="true" /> : <Clock size={20} aria-hidden="true" />}
        {STATUS_LABELS[status]}
      </p>
      <span className={styles.shine} aria-hidden="true" />
    </article>
  )
}
