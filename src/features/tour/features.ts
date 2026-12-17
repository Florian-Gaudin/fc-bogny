/** « La visite » : ce que l'app sait déjà faire, montré à chacun selon ce qu'il peut ouvrir. */

/** Qui peut s'en servir : tout le monde, un compte connecté, les responsables d'équipe, la buvette, les dirigeants. */
export type Audience = 'tous' | 'compte' | 'equipes' | 'buvette' | 'dirigeants'

export interface Feature {
  id: string
  title: string
  pitch: string
  audience: Audience
  /** La vraie page, ouverte par « Essayer ». */
  to: string
}

export const FEATURES: Feature[] = [
  {
    id: 'match',
    title: 'Le prochain match en un clin d’œil',
    pitch: 'Adversaire, heure, stade : tout est sur l’accueil. Un geste pour l’itinéraire, un autre pour l’agenda.',
    audience: 'tous',
    to: '/matchs',
  },
  {
    id: 'agenda',
    title: 'Les matchs dans ton agenda',
    pitch: 'Abonne-toi une fois : chaque match s’ajoute, chaque changement d’horaire suit tout seul.',
    audience: 'tous',
    to: '/calendrier',
  },
  {
    id: 'classements',
    title: 'Scores et classements sans rien saisir',
    pitch: 'Ils arrivent de la FFF, pour toutes les équipes engagées en championnat.',
    audience: 'tous',
    to: '/classements',
  },
  {
    id: 'equipe',
    title: 'Ton équipe en premier',
    pitch: 'Choisis l’équipe à suivre : son prochain match, son dernier score et sa place t’attendent sur l’accueil.',
    audience: 'tous',
    to: '/',
  },
  {
    id: 'actus',
    title: 'La vie du club, à partager',
    pitch: 'Les actus défilent sur l’accueil. Un bouton pour les envoyer sur WhatsApp ou Facebook.',
    audience: 'tous',
    to: '/actus',
  },
  {
    id: 'carte',
    title: 'Ta carte de membre',
    pitch: 'Toujours sur toi, avec ta photo. Un QR code suffit pour la vérifier.',
    audience: 'compte',
    to: '/carte',
  },
  {
    id: 'compo',
    title: 'La compo sur le tableau',
    pitch: 'Place les joueurs du bout du doigt, puis envoie l’image au groupe.',
    audience: 'tous',
    to: '/compo',
  },
  {
    id: 'taches',
    title: 'À toi de jouer',
    pitch: 'Ce qui t’attend, et rien d’autre : un score à saisir, une carte à valider, une photo à ajouter.',
    audience: 'compte',
    to: '/',
  },
  {
    id: 'buvette',
    title: 'La caisse de la buvette',
    pitch: 'Même sans réseau. La monnaie se calcule toute seule, le bilan réunit tous les téléphones.',
    audience: 'buvette',
    to: '/buvette',
  },
  {
    id: 'effectifs',
    title: 'Les effectifs bien rangés',
    pitch: 'Une fiche par joueur : équipes, parents, accord photo. Importe ta liste Excel en une fois.',
    audience: 'equipes',
    to: '/effectifs',
  },
  {
    id: 'invitations',
    title: 'Inviter en un lien',
    pitch: 'Un lien sur WhatsApp, et la personne arrive avec le bon rôle : coach, bénévole, joueur.',
    audience: 'dirigeants',
    to: '/admin/invitations',
  },
  {
    id: 'reseaux',
    title: 'Une actu, une image pour Facebook',
    pitch: 'Écris l’actu sur ton téléphone. L’image et le texte pour les réseaux sont prêts.',
    audience: 'dirigeants',
    to: '/admin/actus',
  },
  {
    id: 'installer',
    title: 'L’app sur ton écran d’accueil',
    pitch: 'Pas de magasin d’applications : deux gestes, et le logo du club est à côté de tes autres applis.',
    audience: 'tous',
    to: '/installer',
  },
  {
    id: 'vestiaire',
    title: 'Et la suite ? C’est toi qui choisis',
    pitch: '24 idées pour les prochaines versions. Garde tes préférées et compose ton onze.',
    audience: 'tous',
    to: '/vestiaire',
  },
]

export const AUDIENCE_LABELS: Record<Audience, string> = {
  tous: 'Pour tous',
  compte: 'Avec un compte',
  equipes: 'Coachs et dirigeants',
  buvette: 'Bénévoles buvette',
  dirigeants: 'Dirigeants',
}

export interface Viewer {
  signedIn: boolean
  isStaff: boolean
  isCoach: boolean
  hasBuvette: boolean
}

/** Ce que la personne peut vraiment utiliser. Sans compte : ce qui est ouvert à tous, plus la carte pour donner envie. */
export function featuresFor(v: Viewer): Feature[] {
  return FEATURES.filter((f) => {
    if (f.audience === 'tous') return true
    if (f.audience === 'compte') return true
    if (f.audience === 'equipes') return v.isStaff || v.isCoach
    if (f.audience === 'buvette') return v.hasBuvette
    return v.isStaff
  }).filter((f) => v.signedIn || f.id !== 'taches')
}

const DONE = 'fcb:visite'

export function tourDone(): boolean {
  try {
    return localStorage.getItem(DONE) !== null
  } catch {
    return false
  }
}

export function markTourDone(): void {
  try {
    localStorage.setItem(DONE, new Date().toISOString())
  } catch {
    // navigation privée : la visite sera proposée à nouveau
  }
}
