import type { Enums } from '../../lib/database.types'

export type AppRole = Enums<'app_role'>

export const ROLE_LABELS: Record<AppRole, string> = {
  supporter: 'Supporter',
  joueur: 'Joueur',
  coach: 'Coach',
  dirigeant: 'Dirigeant',
  president: 'Président',
}

/** Du moins au plus élevé (même ordre que l'enum en base). */
export const ROLES: AppRole[] = ['supporter', 'joueur', 'coach', 'dirigeant', 'president']

/** Rôles qu'un dirigeant peut donner ou retirer (même règle qu'en base, set_member_role). */
const DIRIGEANT_ASSIGNABLE: AppRole[] = ['supporter', 'joueur', 'coach']

export function isStaffRole(role: AppRole | null | undefined): boolean {
  return role === 'dirigeant' || role === 'president'
}

/** Rôles qu'un membre peut proposer dans une invitation (même règle qu'en base). */
export function invitableRoles(inviter: AppRole | null | undefined): AppRole[] {
  if (inviter === 'president') return ROLES
  if (inviter === 'dirigeant') return DIRIGEANT_ASSIGNABLE
  return []
}

/** Rôles que `actor` peut donner à un membre qui a aujourd'hui le rôle `target` ([] : non modifiable). */
export function assignableRoles(actor: AppRole | null | undefined, target: AppRole): AppRole[] {
  if (actor === 'president') return ROLES
  if (actor === 'dirigeant' && DIRIGEANT_ASSIGNABLE.includes(target)) return DIRIGEANT_ASSIGNABLE
  return []
}

interface NameParts {
  first_name?: string | null
  last_name?: string | null
  email?: string | null
}

/** « Kevin Martin », à défaut l'e-mail, à défaut « Membre ». */
export function displayName({ first_name, last_name, email }: NameParts): string {
  const name = [first_name, last_name].filter(Boolean).join(' ').trim()
  return name || email || 'Membre'
}

/** Initiales pour l'avatar : « KM ». */
export function initials(parts: NameParts): string {
  const name = displayName(parts)
  if (name.includes('@')) return name.charAt(0).toUpperCase()
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}
