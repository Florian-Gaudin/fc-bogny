import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CalendarDays, PartyPopper, Smartphone, Trophy, type LucideIcon } from 'lucide-react'
import { Button } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { formatMatchDay, formatShortDay, formatTime } from '../../lib/dates'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { Avatar } from '../auth/Avatar'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { ordinal } from '../fff/fff'
import { isStandalone } from '../install/platform'
import { usePastMatches, useUpcomingMatches } from '../matches/api'
import { matchSides } from '../matches/format'
import { useStandings } from '../standings/api'
import { welcomeNews } from './news'
import styles from './WelcomeDialog.module.css'

const PREVIEW_PARAM = 'apercu-bienvenue'

/** Accueil du président à sa première connexion (une seule fois par compte). Aperçu : « /?apercu-bienvenue ». */
export function WelcomeDialog() {
  const { profile, isPresident, refreshProfile } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [closed, setClosed] = useState(false)
  const preview = new URLSearchParams(search).has(PREVIEW_PARAM)

  const open = isPresident && Boolean(profile?.first_name) && (preview || (!closed && !profile?.welcomed_at))
  if (!open || !profile) return null

  function close() {
    setClosed(true)
    if (preview) {
      void navigate(pathname, { replace: true })
      return
    }
    // Sans réseau, le message reviendra à la prochaine ouverture : sans gravité
    void supabase
      ?.from('profiles')
      .update({ welcomed_at: new Date().toISOString() })
      .eq('id', profile!.id)
      .then(({ error }) => (error ? undefined : refreshProfile()))
  }

  return <Content firstName={profile.first_name!} onClose={close} />
}

function Content({ firstName, onClose }: { firstName: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const club = useClubIdentity()
  const now = useNow(60_000)
  const past = usePastMatches()
  const upcoming = useUpcomingMatches()
  const standings = useStandings()
  const news = welcomeNews(past.data ?? [], upcoming.data ?? [], standings.data ?? [], club.firstTeamName, now)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  }, [])

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header className={styles.top}>
        <span className={styles.confetti} aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <Avatar size={112} className={styles.photo} />
        <h2 id="welcome-title" className={styles.title}>
          Bienvenue Président&nbsp;!
        </h2>
      </header>

      <div className={styles.body}>
        <p className={styles.lead}>
          {firstName}, voici l’app du {club.name}. Matchs, classements, compos, buvette&nbsp;: tout ton club tient dans ta poche.
        </p>

        {(news.result || news.next || news.rank) && (
          <ul className={styles.news} aria-label="Les dernières nouvelles du club">
            {news.result && (
              <Item icon={PartyPopper} label={news.result.isWin ? 'Dernière victoire' : 'Dernier résultat'}>
                <strong>
                  {news.result.match.team?.name} {news.result.match.score_for}–{news.result.match.score_against} {news.result.match.opponent}
                </strong>
                <span>{formatShortDay(new Date(news.result.match.kickoff_at))}</span>
              </Item>
            )}
            {news.rank && (
              <Item icon={Trophy} label={news.rank.competition}>
                <strong>
                  {news.rank.teamName} : {ordinal(news.rank.row.rank)} avec {news.rank.row.points} points
                </strong>
              </Item>
            )}
            {news.next && (
              <Item icon={CalendarDays} label={`Prochain match${news.next.team ? ` · ${news.next.team.name}` : ''}`}>
                <strong>{matchSides(news.next, club.shortName).join(' – ')}</strong>
                <span>
                  {formatMatchDay(new Date(news.next.kickoff_at))} à {formatTime(new Date(news.next.kickoff_at))}
                </span>
              </Item>
            )}
          </ul>
        )}

        <Button block onClick={onClose}>
          Découvrir mon app
        </Button>
        {!isStandalone() && (
          <Link to="/installer" className={buttonClass('secondary', true)} onClick={onClose}>
            <Smartphone size={20} aria-hidden="true" />
            Installer l’app
          </Link>
        )}
      </div>
    </dialog>
  )
}

function Item({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <li className={styles.item}>
      <Icon size={22} aria-hidden="true" />
      <span className={styles.itemText}>
        <span className={styles.itemLabel}>{label}</span>
        {children}
      </span>
    </li>
  )
}
