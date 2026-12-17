import { Link } from 'react-router'
import { Camera, ChevronRight, CircleCheck, ClipboardList, Coffee, Gift, IdCard, ImageOff, Newspaper, Trophy, UserRoundPlus, type LucideIcon } from 'lucide-react'
import { uiStyles } from '../../components/ui/styles'
import { useNow } from '../../lib/useNow'
import { useAccounts } from '../accounts/api'
import { useAuth } from '../auth/authContext'
import { useBuvetteAccess } from '../buvette/access'
import { useMyCard } from '../card/api'
import { cardStatus } from '../card/logic'
import { useAllUpcomingMatches, usePastMatches } from '../matches/api'
import { useWishlists } from '../gift/api'
import { useMembers } from '../members/api'
import { useAllNews } from '../news/api'
import { useClubLineups, useManagedTeams } from '../tactics/clubApi'
import styles from './HomeRows.module.css'
import { buildTasks, type TaskIcon } from './tasks'

const ICONS: Record<TaskIcon, LucideIcon> = { carte: IdCard, photo: ImageOff, score: Trophy, parent: UserRoundPlus, compo: ClipboardList, buvette: Coffee, actu: Newspaper, profil: Camera, fiche: IdCard, cadeau: Gift }

const WEEK = 7 * 86_400_000

/** Accueil, pour les comptes connectés : ce qui les attend, et rien d'autre. */
export function YourTurn() {
  const { session } = useAuth()
  return session ? <Tasks userId={session.user.id} /> : null
}

function Tasks({ userId }: { userId: string }) {
  const { isStaff, isPresident, role } = useAuth()
  const isCoach = role === 'coach'
  const now = useNow(10 * 60_000)
  const accounts = useAccounts(isStaff)
  const members = useMembers()
  const past = usePastMatches()
  const upcoming = useAllUpcomingMatches()
  const news = useAllNews(isStaff)
  const lineups = useClubLineups()
  const teams = useManagedTeams()
  const card = useMyCard(userId)
  const wishlists = useWishlists(isPresident)
  const hasBuvette = useBuvetteAccess() === 'oui'

  // On attend d'avoir tout : une liste qui change sous le doigt est pénible
  const loading = [card, ...(isStaff ? [accounts, members, news] : []), ...(isPresident ? [wishlists] : []), ...(isCoach ? [members, lineups, teams] : [])].some((q) => q.isLoading)
  if (loading) return null

  const tasks = buildTasks({
    now,
    isStaff,
    isCoach,
    hasBuvette,
    accounts: accounts.data ?? [],
    members: members.data ?? [],
    past: past.data ?? [],
    upcoming: upcoming.data ?? [],
    news: news.data ?? [],
    lineupTeamIds: (lineups.data ?? []).filter((l) => now.getTime() - l.updatedAt < WEEK).map((l) => Number(l.squadId)),
    myTeamIds: isCoach ? (teams.data ?? []).map((t) => t.id) : [],
    ideasWaiting: isPresident && wishlists.isSuccess && !wishlists.data.some((w) => w.profileId === userId && w.sentAt),
    card: card.data ? { valid: cardStatus(card.data.validSeason, now) === 'valide', hasPhoto: card.data.photo !== null } : null,
  })

  return (
    <section aria-labelledby="your-turn-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="your-turn-title" className={uiStyles.sectionTitle}>
          À toi de jouer
        </h2>
      </div>
      {tasks.length === 0 ? (
        <p className={styles.allGood}>
          <CircleCheck size={24} aria-hidden="true" /> Tout est en ordre. Bon match !
        </p>
      ) : (
        <ul className={styles.rows}>
          {tasks.map((t) => {
            const Icon = ICONS[t.icon]
            return (
              <li key={t.id}>
                <Link to={t.to} className={styles.row}>
                  <span className={`${styles.mark} ${styles[t.tone]} num`}>{t.count ?? <Icon size={22} aria-hidden="true" />}</span>
                  <span className={styles.text}>
                    <strong>{t.title}</strong>
                    <span>{t.detail}</span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
