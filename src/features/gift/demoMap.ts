import type { ComponentType } from 'react'
import * as d from './demos'

/** Démo de chaque idée (identifiants de ideas.ts). */
export const DEMOS: Record<string, ComponentType> = {
  convocations: d.Convocations,
  reports: d.Reports,
  covoiturage: d.Covoiturage,
  dossiers: d.Dossiers,
  benevoles: d.Benevoles,
  direct: d.Direct,
  inscription: d.Inscription,
  entrainements: d.Entrainements,
  presences: d.Presences,
  messages: d.Messages,
  'homme-du-match': d.HommeDuMatch,
  pronostics: d.Pronostics,
  saison: d.Saison,
  evenements: d.Evenements,
  'tableau-de-bord': d.TableauDeBord,
  tresorerie: d.Tresorerie,
  terrains: d.Terrains,
  sponsors: d.Sponsors,
  album: d.Album,
  famille: d.Famille,
  contacts: d.Contacts,
  materiel: d.Materiel,
  boutique: d.Boutique,
  recap: d.Recap,
}
