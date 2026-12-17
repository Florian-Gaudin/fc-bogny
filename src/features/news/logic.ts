/** Actualités : catégories, modèles, texte pour les réseaux sociaux. Logique pure, testée. */
import { formatMatchDay, formatTime } from '../../lib/dates'
import { plainText } from '../../lib/text'
import { matchOutcome, type MatchWithTeam } from '../matches/api'

export type Category = 'resultats' | 'vie-du-club' | 'evenement' | 'jeunes' | 'partenaires'

export const CATEGORY_LABELS: Record<Category, string> = {
  resultats: 'Résultats',
  'vie-du-club': 'Vie du club',
  evenement: 'Événement',
  jeunes: 'Jeunes',
  partenaires: 'Partenaires',
}

export interface News {
  id: string
  title: string
  category: Category
  body: string
  coverPath: string | null
  coverAlt: string | null
  photos: string[]
  eventAt: string | null
  eventPlace: string | null
  status: 'brouillon' | 'publie'
  publishedAt: string | null
  pinned: boolean
  imageConsent: boolean
  isExample: boolean
}

export type NewsState = 'exemple' | 'brouillon' | 'programmee' | 'publiee'

export function newsState(n: Pick<News, 'isExample' | 'status' | 'publishedAt'>, now: Date): NewsState {
  if (n.isExample) return 'exemple'
  if (n.status === 'brouillon' || !n.publishedAt) return 'brouillon'
  return Date.parse(n.publishedAt) > now.getTime() ? 'programmee' : 'publiee'
}

/** Épinglées d'abord, puis les plus récentes. Un événement passé n'est plus mis en avant. */
export function sortNews(list: News[], now: Date): News[] {
  const top = (n: News) => n.pinned && (!n.eventAt || Date.parse(n.eventAt) > now.getTime() - 86_400_000)
  return [...list].sort((a, b) => Number(top(b)) - Number(top(a)) || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

/* ---------- Texte : paragraphes, listes « - », **gras** ---------- */

export type Block = { type: 'p'; text: string } | { type: 'ul'; items: string[] }

export function parseBody(body: string): Block[] {
  const blocks: Block[] = []
  for (const chunk of body.replace(/\r/g, '').split(/\n\s*\n/)) {
    let lines: string[] = []
    let items: string[] = []
    const flush = () => {
      if (lines.length > 0) blocks.push({ type: 'p', text: lines.join('\n') })
      if (items.length > 0) blocks.push({ type: 'ul', items })
      lines = []
      items = []
    }
    for (const line of chunk.split('\n')) {
      const item = /^\s*[-•]\s+(.+)$/.exec(line)
      if (item ? lines.length > 0 : items.length > 0) flush()
      if (item) items.push(item[1]!)
      else if (line.trim()) lines.push(line.trim())
    }
    flush()
  }
  return blocks
}

/** Morceaux d'une ligne : texte, gras, adresse web. */
export function parseInline(text: string): { kind: 'text' | 'bold' | 'link'; text: string }[] {
  return text
    .split(/(\*\*[^*]+\*\*|https?:\/\/[^\s]+[^\s.,;:!?)])/)
    .filter(Boolean)
    .map((part) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return { kind: 'bold', text: part.slice(2, -2) }
      return { kind: /^https?:\/\//.test(part) ? 'link' : 'text', text: part }
    })
}

export function excerpt(body: string, max = 140): string {
  const text = body.replace(/\*\*/g, '').replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`
}

export function eventLine(n: Pick<News, 'eventAt' | 'eventPlace'>): string | null {
  if (!n.eventAt) return n.eventPlace || null
  const at = new Date(n.eventAt)
  return [`${formatMatchDay(at)} à ${formatTime(at)}`, n.eventPlace].filter(Boolean).join(' · ')
}

/* ---------- Réseaux sociaux ---------- */

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** « FC Bogny » → « #FCBogny » */
const hashtag = (s: string) => `#${plainText(s).split(' ').map(capital).join('')}`

const TAGS: Record<Category, string[]> = {
  resultats: ['Football', 'Ardennes'],
  'vie-du-club': ['Ardennes'],
  evenement: ['Ardennes', 'Sortir'],
  jeunes: ['FootballDesJeunes', 'Ardennes'],
  partenaires: ['Partenaires', 'Ardennes'],
}

/** Publication prête à coller : titre, date, texte, adresse de l'app, mots-dièse. */
export function socialText(n: News, clubShortName: string, link: string): string {
  const event = eventLine(n)
  return [
    n.title.toUpperCase(),
    event && `📅 ${capital(event)}`,
    n.body.replace(/\*\*/g, '').trim(),
    link && `Toute l’actu du club : ${link}`,
    [hashtag(clubShortName), ...TAGS[n.category].map((t) => `#${t}`)].join(' '),
  ]
    .filter(Boolean)
    .join('\n\n')
}

/* ---------- Modèles ---------- */

export interface Draft {
  title: string
  category: Category
  body: string
}

/** Actu de résultat, à partir d'un match : il ne reste qu'à raconter. */
export function resultDraft(m: MatchWithTeam, clubShortName: string): Draft {
  const team = m.team?.name ?? clubShortName
  const score = `${m.score_for}–${m.score_against}`
  const outcome = matchOutcome(m)
  const plural = /^(seniors|u[0-9])/i.test(team)
  const subject = plural ? `Les ${team}` : team
  const title =
    outcome === 'V'
      ? `${subject} ${plural ? 's’imposent' : 's’impose'} ${score} contre ${m.opponent}`
      : outcome === 'N'
        ? `${subject} ${plural ? 'partagent' : 'partage'} les points avec ${m.opponent} (${score})`
        : `${subject} ${plural ? 's’inclinent' : 's’incline'} ${score} contre ${m.opponent}`
  const day = formatMatchDay(new Date(m.kickoff_at))
  return {
    title: title.slice(0, 120),
    category: /^u[0-9]/i.test(team) ? 'jeunes' : 'resultats',
    body: `${capital(day)}, ${m.is_home ? 'à domicile' : `à l’extérieur, chez ${m.opponent}`}${m.competition ? ` (${m.competition})` : ''}.\n\nRaconte ici le match : les temps forts, les buteurs, l’ambiance.\n\nMerci aux supporters et aux bénévoles !`,
  }
}

export const EVENT_DRAFT: Draft = {
  title: '',
  category: 'evenement',
  body: 'Présente l’événement en une phrase.\n\n**Au programme :**\n- \n- \n\n**Tarifs :** \n\n**Renseignements :** ',
}
