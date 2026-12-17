import type { LucideIcon } from 'lucide-react'
import { BookOpen, CalendarCheck, ClipboardList, Coffee, Gift, IdCard, Newspaper, Palette, Smartphone, Trophy, Users } from 'lucide-react'

export interface AppModule {
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** Faux tant que le module n'est pas livré : la tuile affiche « Bientôt ». */
  ready: boolean
  /** Qui voit la tuile : dirigeants, responsables d'équipe (coachs compris) ou buvette. Absent : tout le monde. */
  audience?: 'dirigeants' | 'equipes' | 'buvette'
}

/** Modules affichés en tuiles sur l'accueil et dans « Plus », dans cet ordre. */
export const MODULES: AppModule[] = [
  { path: '/actus', label: 'Actus', description: 'La vie du club', icon: Newspaper, ready: true },
  { path: '/classements', label: 'Classements', description: 'Toutes les équipes', icon: Trophy, ready: true },
  { path: '/calendrier', label: 'Calendrier', description: 'Les matchs dans ton agenda', icon: CalendarCheck, ready: true },
  { path: '/compo', label: 'Compo', description: 'Tableau tactique', icon: ClipboardList, ready: true },
  { path: '/effectifs', label: 'Effectifs', description: 'Joueurs et contacts', icon: Users, ready: true, audience: 'equipes' },
  { path: '/buvette', label: 'Buvette', description: 'Caisse et bilan', icon: Coffee, ready: true, audience: 'buvette' },
  { path: '/carte', label: 'Ma carte', description: 'Carte de membre', icon: IdCard, ready: true },
  { path: '/installer', label: 'Installer l’app', description: 'Sur ton téléphone', icon: Smartphone, ready: true },
  { path: '/reglages', label: 'Réglages', description: 'Logo et couleurs', icon: Palette, ready: true, audience: 'dirigeants' },
  { path: '/vestiaire', label: 'Vestiaire des idées', description: 'La suite de l’app, avec toi', icon: Gift, ready: true, audience: 'dirigeants' },
  { path: '/guide', label: 'Guide', description: 'Le mode d’emploi', icon: BookOpen, ready: true, audience: 'dirigeants' },
]
