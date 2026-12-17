/** « Le vestiaire des idées » : ce que l'app pourrait faire ensuite. */
import {
  Banknote,
  Bell,
  CalendarClock,
  CalendarRange,
  Car,
  ChartLine,
  ClipboardCheck,
  Crown,
  FileCheck2,
  FolderCheck,
  HandHeart,
  Handshake,
  Images,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  PartyPopper,
  Phone,
  Radio,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react'

export const ROLES = ['Président', 'Coach', 'Joueur', 'Parent', 'Bénévole', 'Supporter'] as const
export type IdeaRole = (typeof ROLES)[number]

export interface Idea {
  id: string
  title: string
  /** Nom court, sous le pion du terrain. */
  short: string
  pitch: string
  roles: IdeaRole[]
  icon: LucideIcon
}

export const IDEAS: Idea[] = [
  { id: 'convocations', title: 'Les convocations', short: 'Convocations', pitch: 'Le coach choisit, chacun répond d’un geste. Fini les 40 messages WhatsApp du vendredi soir.', roles: ['Coach', 'Joueur', 'Parent'], icon: ClipboardCheck },
  { id: 'reports', title: 'Match reporté ? Tout le monde le sait', short: 'Reports', pitch: 'Terrain gelé : un bouton, et chaque joueur, parent et supporter concerné reçoit l’alerte.', roles: ['Président', 'Coach', 'Joueur', 'Parent', 'Supporter'], icon: Bell },
  { id: 'covoiturage', title: 'Le covoiturage', short: 'Covoiturage', pitch: 'Qui conduit, combien de places, départ à quelle heure. Les voitures se remplissent toutes seules.', roles: ['Parent', 'Joueur', 'Coach'], icon: Car },
  { id: 'dossiers', title: 'Les dossiers sans prise de tête', short: 'Dossiers', pitch: 'Licence, cotisation, pièces manquantes : en rouge ce qui bloque, en vert ce qui est réglé.', roles: ['Président'], icon: FolderCheck },
  { id: 'benevoles', title: 'Le planning des bénévoles', short: 'Bénévoles', pitch: 'Buvette, touche, lavage des maillots : chacun prend un créneau, l’app le lui rappelle.', roles: ['Bénévole', 'Président', 'Parent'], icon: HandHeart },
  { id: 'direct', title: 'Le score en direct', short: 'Direct', pitch: 'Un supporter au bord du terrain, et tout Bogny vit le match. But après but.', roles: ['Supporter', 'Parent', 'Bénévole'], icon: Radio },
  { id: 'inscription', title: 'S’inscrire depuis son canapé', short: 'Inscriptions', pitch: 'Les étapes une par une, les tarifs, les papiers en photo. La rentrée sans la file d’attente.', roles: ['Parent', 'Joueur', 'Président'], icon: FileCheck2 },
  { id: 'entrainements', title: 'Les horaires d’entraînement', short: 'Entraînements', pitch: 'Le bon jour, la bonne heure, le bon terrain. Et l’alerte quand c’est annulé.', roles: ['Joueur', 'Parent', 'Coach'], icon: CalendarClock },
  { id: 'presences', title: 'L’appel en dix secondes', short: 'Présences', pitch: 'Un geste par joueur à l’entraînement. À la fin du mois, l’assiduité de chacun.', roles: ['Coach'], icon: ListChecks },
  { id: 'messages', title: 'Le bon message aux bonnes personnes', short: 'Messages', pitch: 'Tous les parents des U13, ou seulement les éducateurs. Personne d’autre n’est dérangé.', roles: ['Président', 'Coach'], icon: MessagesSquare },
  { id: 'homme-du-match', title: 'L’homme du match', short: 'Homme du match', pitch: 'Le vote ouvre au coup de sifflet final. Le verdict tombe à la troisième mi-temps.', roles: ['Joueur', 'Supporter'], icon: Star },
  { id: 'pronostics', title: 'Les pronos du village', short: 'Pronostics', pitch: 'Chacun tente son score. Au classement, le président affrontera peut-être son boulanger.', roles: ['Supporter', 'Joueur', 'Parent'], icon: Crown },
  { id: 'saison', title: 'Ma saison en chiffres', short: 'Ma saison', pitch: 'Matchs joués, buts, passes : chaque joueur a sa fiche, comme les pros.', roles: ['Joueur', 'Parent'], icon: ChartLine },
  { id: 'evenements', title: 'Les soirées qui affichent complet', short: 'Événements', pitch: 'Loto, repas, tournoi : on réserve sa table dans l’app, et tu sais combien de couverts prévoir.', roles: ['Président', 'Supporter', 'Parent', 'Bénévole'], icon: PartyPopper },
  { id: 'tableau-de-bord', title: 'Le club d’un coup d’œil', short: 'Tableau de bord', pitch: 'Licenciés, finances, résultats, alertes : tout ce qu’un président veut savoir le lundi matin.', roles: ['Président'], icon: LayoutDashboard },
  { id: 'tresorerie', title: 'La caisse du club au clair', short: 'Trésorerie', pitch: 'Cotisations, buvette, dépenses : ce qui rentre, ce qui sort, sans tableur.', roles: ['Président'], icon: Banknote },
  { id: 'terrains', title: 'Qui joue où, à quelle heure', short: 'Terrains', pitch: 'Quand trois équipes reçoivent le même samedi, terrains et vestiaires se rangent sans conflit.', roles: ['Président', 'Coach'], icon: CalendarRange },
  { id: 'sponsors', title: 'Les partenaires chouchoutés', short: 'Sponsors', pitch: 'Leur logo en bonne place, ce qu’on leur a promis, et la date du renouvellement.', roles: ['Président'], icon: Handshake },
  { id: 'album', title: 'L’album du club', short: 'Album photo', pitch: 'Les photos de chaque match réunies, avec l’accord des familles respecté automatiquement.', roles: ['Parent', 'Joueur', 'Supporter'], icon: Images },
  { id: 'famille', title: 'Un compte pour toute la famille', short: 'Famille', pitch: 'Deux enfants, deux équipes : tous leurs rendez-vous au même endroit.', roles: ['Parent'], icon: Users },
  { id: 'contacts', title: 'Qui appeler ?', short: 'Contacts', pitch: 'Inscrire un enfant, louer la salle, parler au coach des U11 : le bon interlocuteur, tout de suite.', roles: ['Parent', 'Supporter'], icon: Phone },
  { id: 'materiel', title: 'Où sont les chasubles ?', short: 'Matériel', pitch: 'Ballons, maillots, plots : qui a quoi, et ce qu’il faut racheter.', roles: ['Coach', 'Bénévole'], icon: Shirt },
  { id: 'boutique', title: 'La boutique des Rouges', short: 'Boutique', pitch: 'L’écharpe, le survêt, la gourde : on choisit sa taille, on récupère au club-house.', roles: ['Supporter', 'Parent', 'Joueur'], icon: ShoppingBag },
  { id: 'recap', title: 'Le récap du dimanche soir', short: 'Récap week-end', pitch: 'Toutes les équipes, tous les scores, en une image prête pour Facebook. Sans rien faire.', roles: ['Président', 'Supporter'], icon: Sparkles },
]

export const ideaById = (id: string): Idea | undefined => IDEAS.find((i) => i.id === id)

export const FIELD = 10

/** Déplace ou échange deux idées (terrain et banc forment une seule liste ordonnée). */
export function swapPicks(picks: string[], a: number, b: number): string[] {
  if (a === b || !picks[a] || !picks[b]) return picks
  const next = [...picks]
  ;[next[a], next[b]] = [next[b]!, next[a]!]
  return next
}

/** Texte à envoyer : l'ordre compte. */
export function picksText(picks: string[], note: string): string {
  const names = picks.map(ideaById).filter((i): i is Idea => i !== undefined)
  const line = (i: Idea, n: number) => `${n + 1}. ${i.title}`
  return [
    'Mon onze de départ pour l’app du club ⚽',
    names.slice(0, FIELD).map(line).join('\n'),
    names.length > FIELD ? `Sur le banc : ${names.slice(FIELD).map((i) => i.short).join(', ')}` : '',
    note.trim(),
  ]
    .filter(Boolean)
    .join('\n\n')
}
