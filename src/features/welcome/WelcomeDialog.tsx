import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Gift, Smartphone, Trophy } from 'lucide-react'
import { TeamCrest } from '../../components/TeamCrest'
import { Button } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { formatClock, formatShortDay } from '../../lib/dates'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { Avatar } from '../auth/Avatar'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { ordinal } from '../fff/fff'
import { isStandalone } from '../install/platform'
import { usePastMatches, useUpcomingMatches, type MatchWithTeam } from '../matches/api'
import { useStandings } from '../standings/api'
import { welcomeNews } from './news'
import styles from './WelcomeDialog.module.css'

const PREVIEW_PARAM = 'apercu-bienvenue'

/** Accueil du président à sa première connexion (une seule fois par compte). Aperçu : « /?apercu-bienvenue ». */
export function WelcomeDialog() {
  const { loading, session, profile, isPresident, refreshProfile } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [closed, setClosed] = useState(false)
  const preview = new URLSearchParams(search).has(PREVIEW_PARAM)

  if (preview && !loading && !session) return <Navigate to={`/connexion?retour=${encodeURIComponent(`/?${PREVIEW_PARAM}`)}`} replace />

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
        <Avatar size={96} className={styles.photo} />
        <h2 id="welcome-title" className={styles.title}>
          Bienvenue Président&nbsp;!
        </h2>
      </header>

      <div className={styles.body}>
        <p className={styles.lead}>
          {firstName}, tout ton club tient dans ta poche.
        </p>

        {(news.result || news.next || news.rank) && (
          <ul className={styles.news} aria-label="Les dernières nouvelles du club">
            {news.result && (
              <Duel
                label={news.result.isWin ? 'Dernière victoire' : 'Dernier résultat'}
                match={news.result.match}
                clubName={club.shortName}
              />
            )}
            {news.next && <Duel label="Prochain match" match={news.next} clubName={club.shortName} />}
            {news.rank && (
              <li className={styles.rank}>
                <Trophy size={22} aria-hidden="true" />
                <span>
                  <span className={styles.label}>{news.rank.competition}</span>
                  <strong>
                    {news.rank.teamName} : {ordinal(news.rank.row.rank)} avec {news.rank.row.points} points
                  </strong>
                </span>
              </li>
            )}
          </ul>
        )}

        <div className={styles.actions}>
          <Button block onClick={onClose}>
            Découvrir mon app
          </Button>
          <div className={isStandalone() ? undefined : styles.pair}>
            <Link to="/vestiaire" className={buttonClass('secondary', true)} onClick={onClose}>
              <Gift size={20} aria-hidden="true" />
              Ma surprise
            </Link>
            {!isStandalone() && (
              <Link to="/installer" className={buttonClass('secondary', true)} onClick={onClose}>
                <Smartphone size={20} aria-hidden="true" />
                Installer
              </Link>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}

/** Match en face-à-face, écusson contre écusson ; l'équipe qui reçoit à gauche. */
function Duel({ label, match, clubName }: { label: string; match: MatchWithTeam; clubName: string }) {
  const kickoff = new Date(match.kickoff_at)
  const played = match.score_for !== null && match.score_against !== null
  const us = <Side name={clubName} own />
  const them = <Side name={match.opponent} src={match.opponent_logo} />
  const [left, right] = match.is_home ? [match.score_for, match.score_against] : [match.score_against, match.score_for]
  return (
    <li className={styles.duel}>
      <span className={styles.label}>{[label, match.team?.name].filter(Boolean).join(' · ')}</span>
      <span className={styles.sides}>
        {match.is_home ? us : them}
        <span className={styles.middle}>
          <span className={`${styles.big} num`}>{played ? `${left} – ${right}` : formatClock(kickoff)}</span>
          <span className={styles.day}>{formatShortDay(kickoff)}</span>
        </span>
        {match.is_home ? them : us}
      </span>
    </li>
  )
}

function Side({ name, src, own }: { name: string; src?: string | null; own?: boolean }) {
  return (
    <span className={styles.side}>
      <TeamCrest name={name} src={src} own={own} size={52} />
      <span className={styles.sideName}>{name}</span>
    </span>
  )
}
