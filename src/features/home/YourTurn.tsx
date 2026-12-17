import { Link } from 'react-router'
import { Camera, ChevronRight, PlayCircle, CircleCheck, ClipboardList, Coffee, Gift, IdCard, ImageOff, Newspaper, Trophy, UserRoundPlus, type LucideIcon } from 'lucide-react'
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
import { PileCard } from './Pile'
import { tourDone } from '../tour/features'
import { buildTasks, type Task, type TaskIcon } from './tasks'

const ICONS: Record<TaskIcon, LucideIcon> = { carte: IdCard, photo: ImageOff, score: Trophy, parent: UserRoundPlus, compo: ClipboardList, buvette: Coffee, actu: Newspaper, profil: Camera, fiche: IdCard, cadeau: Gift, visite: PlayCircle }

const WEEK = 7 * 86_400_000

/** Accueil, pour les comptes connectés : ce qui les attend, et rien d'autre. */
export function YourTurn() {
  const { session, available } = useAuth()
  if (session) return <Tasks userId={session.user.id} />
  // Sans compte : une seule chose à faire, composer son onze d'idées
  return available ? <TaskCard tasks={buildTasks({ ...VISITOR, tourWaiting: !tourDone() })} /> : null
}

const VISITOR = { now: new Date(0), isStaff: false, isCoach: false, hasBuvette: false, accounts: [], members: [], past: [], upcoming: [], news: [], lineupTeamIds: [], myTeamIds: [], card: null, ideasWaiting: true }

function Tasks({ userId }: { userId: string }) {
  const { isStaff, role } = useAuth()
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
  const wishlists = useWishlists()
  const hasBuvette = useBuvetteAccess() === 'oui'

  // On attend d'avoir tout : une liste qui change sous le doigt est pénible
  const loading = [card, ...(isStaff ? [accounts, members, news] : []), wishlists, ...(isCoach ? [members, lineups, teams] : [])].some((q) => q.isLoading)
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
    tourWaiting: !tourDone(),
    ideasWaiting: wishlists.isSuccess && !wishlists.data.some((w) => w.profileId === userId && w.sentAt),
    card: card.data ? { valid: cardStatus(card.data.validSeason, now) === 'valide', hasPhoto: card.data.photo !== null } : null,
  })

  return <TaskCard tasks={tasks} />
}

function TaskCard({ tasks }: { tasks: Task[] }) {
  return (
    <PileCard id="your-turn-title" tone="rouge" title="À toi de jouer">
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
    </PileCard>
  )
}
