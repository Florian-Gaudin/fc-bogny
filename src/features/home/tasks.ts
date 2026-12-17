/** « À toi de jouer » : ce qui attend vraiment la personne, selon son rôle. Logique pure, testée. */
import type { Account } from '../accounts/logic'
import { isCardValid } from '../accounts/logic'
import type { MatchWithTeam } from '../matches/api'
import { gaps, type Member } from '../members/logic'
import { newsState, type News } from '../news/logic'

export type TaskIcon = 'carte' | 'photo' | 'score' | 'parent' | 'compo' | 'buvette' | 'actu' | 'profil' | 'fiche' | 'cadeau' | 'visite'

export interface Task {
  id: string
  icon: TaskIcon
  /** Nombre à traiter ; absent : on montre l'icône. */
  count?: number
  title: string
  detail: string
  to: string
  tone: 'rouge' | 'ciel' | 'noir' | 'gris'
}

export interface TaskInput {
  now: Date
  isStaff: boolean
  isCoach: boolean
  hasBuvette: boolean
  accounts: Account[]
  members: Member[]
  past: MatchWithTeam[]
  upcoming: MatchWithTeam[]
  news: News[]
  /** Équipes ayant déjà une compo récente (coach). */
  lineupTeamIds: number[]
  /** Équipes du coach. */
  myTeamIds: number[]
  card: { valid: boolean; hasPhoto: boolean } | null
  /** Onze d'idées pas encore envoyé. */
  ideasWaiting?: boolean
  /** Visite de l'app pas encore faite sur cet appareil. */
  tourWaiting?: boolean
}

const DAY = 86_400_000
const s = (n: number) => (n > 1 ? 's' : '')

/** Équipe la plus concernée, pour guider : « Surtout en U13 A ». */
function mostly(members: Member[]): string {
  const counts = new Map<string, number>()
  for (const m of members) for (const t of m.teams) counts.set(t.name, (counts.get(t.name) ?? 0) + 1)
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]
  return top ? `Surtout en ${top[0]}` : 'Dans les effectifs'
}

export function buildTasks(i: TaskInput): Task[] {
  const tasks: Task[] = []
  const at = i.now.getTime()

  if (i.tourWaiting) tasks.push({ id: 'visite', icon: 'visite', title: 'Fais le tour de ton app', detail: 'Ce qu’elle sait déjà faire, en deux minutes', to: '/visite', tone: 'noir' })
  if (i.ideasWaiting) tasks.push({ id: 'idees', icon: 'cadeau', title: 'Compose ton onze d’idées', detail: '24 idées pour la suite de l’app', to: '/vestiaire', tone: 'rouge' })

  if (i.isStaff) {
    const cards = i.accounts.filter((a) => !a.disabled_at && !isCardValid(a, i.now))
    if (cards.length > 0) {
      tasks.push({ id: 'cartes', icon: 'carte', count: cards.length, title: `Carte${s(cards.length)} à valider`, detail: cards.length === 1 ? `${[cards[0]!.first_name, cards[0]!.last_name].filter(Boolean).join(' ') || cards[0]!.email}` : 'Membres inscrits à confirmer', to: '/admin/comptes?carte=a-valider', tone: 'rouge' })
    }
    const missing = i.past.filter((m) => m.status === 'prevu' && at - Date.parse(m.kickoff_at) > 3 * 3_600_000)
    if (missing.length > 0) {
      tasks.push({ id: 'scores', icon: 'score', count: missing.length, title: `Score${s(missing.length)} manquant${s(missing.length)}`, detail: `${missing[0]!.team?.name ?? ''} contre ${missing[0]!.opponent}${missing.length > 1 ? '…' : ''}`, to: '/matchs?vue=resultats', tone: 'noir' })
    }
  }

  if (i.isStaff || i.isCoach) {
    const active = i.members.filter((m) => m.active)
    const parents = active.filter((m) => gaps(m, i.now).includes('parent'))
    if (parents.length > 0) tasks.push({ id: 'parents', icon: 'parent', count: parents.length, title: `Mineur${s(parents.length)} sans parent`, detail: 'Personne à prévenir en cas de besoin', to: '/effectifs?etat=parent', tone: 'rouge' })
    const photos = active.filter((m) => m.photoConsent === null)
    if (photos.length > 0) tasks.push({ id: 'photos', icon: 'photo', count: photos.length, title: `Accord${s(photos.length)} photo à demander`, detail: mostly(photos), to: '/effectifs?etat=photo', tone: 'ciel' })
  }

  if (i.isCoach) {
    const next = i.upcoming.find((m) => m.team && i.myTeamIds.includes(m.team.id) && Date.parse(m.kickoff_at) - at < 7 * DAY)
    if (next?.team && !i.lineupTeamIds.includes(next.team.id)) tasks.push({ id: 'compo', icon: 'compo', title: 'Compo à préparer', detail: `${next.team.name} contre ${next.opponent}`, to: '/compo', tone: 'noir' })
  }

  if (i.isStaff) {
    const drafts = i.news.filter((n) => newsState(n, i.now) === 'brouillon')
    if (drafts.length > 0) tasks.push({ id: 'actus', icon: 'actu', count: drafts.length, title: `Actu${s(drafts.length)} à finir`, detail: drafts[0]!.title, to: '/admin/actus', tone: 'gris' })
  }

  if (i.hasBuvette) {
    const home = i.upcoming.find((m) => m.is_home && Date.parse(m.kickoff_at) - at < 3 * DAY)
    if (home) tasks.push({ id: 'buvette', icon: 'buvette', title: 'Buvette à préparer', detail: `${home.team?.name ?? 'Match'} à domicile contre ${home.opponent}`, to: '/buvette', tone: 'gris' })
  }

  if (i.card && !i.isStaff) {
    if (!i.card.valid) tasks.push({ id: 'ma-carte', icon: 'carte', title: 'Ta carte attend sa validation', detail: 'Un dirigeant doit confirmer ton inscription', to: '/carte', tone: 'ciel' })
  }
  if (i.card && !i.card.hasPhoto) tasks.push({ id: 'ma-photo', icon: 'profil', title: 'Ajoute ta photo', detail: 'Elle apparaît sur ta carte de membre', to: '/compte', tone: 'gris' })

  return tasks
}
