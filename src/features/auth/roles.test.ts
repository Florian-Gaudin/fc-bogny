import { assignableRoles, displayName, initials, invitableRoles, isStaffRole } from './roles'

describe('rôles', () => {
  it('reconnaît les dirigeants', () => {
    expect(isStaffRole('president')).toBe(true)
    expect(isStaffRole('dirigeant')).toBe(true)
    expect(isStaffRole('joueur')).toBe(false)
    expect(isStaffRole(null)).toBe(false)
  })

  it('limite les invitations comme la base', () => {
    expect(invitableRoles('president')).toEqual(['supporter', 'joueur', 'coach', 'dirigeant', 'president'])
    expect(invitableRoles('dirigeant')).toEqual(['supporter', 'joueur', 'coach'])
    expect(invitableRoles('coach')).toEqual([])
    expect(invitableRoles('joueur')).toEqual([])
  })

  it('limite les changements de rôle comme la base', () => {
    expect(assignableRoles('president', 'dirigeant')).toContain('president')
    expect(assignableRoles('dirigeant', 'joueur')).toEqual(['supporter', 'joueur', 'coach'])
    expect(assignableRoles('dirigeant', 'dirigeant')).toEqual([])
    expect(assignableRoles('dirigeant', 'president')).toEqual([])
    expect(assignableRoles('coach', 'joueur')).toEqual([])
  })

  it('un coach n’est pas un dirigeant', () => {
    expect(isStaffRole('coach')).toBe(false)
  })

  it('affiche un nom lisible', () => {
    expect(displayName({ first_name: 'Kevin', last_name: 'Martin' })).toBe('Kevin Martin')
    expect(displayName({ first_name: null, last_name: null, email: 'k@exemple.fr' })).toBe('k@exemple.fr')
    expect(displayName({})).toBe('Membre')
    expect(initials({ first_name: 'Kevin', last_name: 'Martin' })).toBe('KM')
    expect(initials({ email: 'kevin@exemple.fr' })).toBe('K')
  })
})
