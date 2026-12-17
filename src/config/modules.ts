import type { LucideIcon } from 'lucide-react'
import { BookOpen, CalendarCheck, ClipboardList, Coffee, IdCard, Palette, Smartphone, Trophy } from 'lucide-react'

export interface AppModule {
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** Faux tant que le module n'est pas livré : la tuile affiche « Bientôt ». */
  ready: boolean
  /** Réservé aux dirigeants : la tuile n'apparaît que pour eux. */
  staffOnly?: boolean
}

/** Modules affichés en tuiles sur l'accueil et dans « Plus », dans cet ordre. */
export const MODULES: AppModule[] = [
  { path: '/classements', label: 'Classements', description: 'Toutes les équipes', icon: Trophy, ready: true },
  { path: '/calendrier', label: 'Calendrier', description: 'Les matchs dans ton agenda', icon: CalendarCheck, ready: true },
  { path: '/compo', label: 'Compo', description: 'Tableau tactique', icon: ClipboardList, ready: true },
  { path: '/buvette', label: 'Buvette', description: 'Caisse et bilan', icon: Coffee, ready: true },
  { path: '/carte', label: 'Ma carte', description: 'Carte de membre', icon: IdCard, ready: true },
  { path: '/installer', label: 'Installer l’app', description: 'Sur ton téléphone', icon: Smartphone, ready: true },
  { path: '/reglages', label: 'Réglages', description: 'Logo et couleurs', icon: Palette, ready: true, staffOnly: true },
  { path: '/guide', label: 'Guide', description: 'Le mode d’emploi', icon: BookOpen, ready: true, staffOnly: true },
]
