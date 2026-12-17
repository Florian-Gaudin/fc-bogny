import type { ComponentType } from 'react'
import { Actus, Agenda, Buvette, Carte, Classements, Compo, Effectifs, Equipe, Installer, Invitations, Match, Reseaux, Taches, Vestiaire } from './demos'

export const DEMOS: Record<string, ComponentType> = {
  match: Match,
  agenda: Agenda,
  classements: Classements,
  equipe: Equipe,
  actus: Actus,
  carte: Carte,
  compo: Compo,
  taches: Taches,
  buvette: Buvette,
  effectifs: Effectifs,
  invitations: Invitations,
  reseaux: Reseaux,
  installer: Installer,
  vestiaire: Vestiaire,
}
