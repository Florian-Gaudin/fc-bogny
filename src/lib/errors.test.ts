import { friendlyError } from './errors'

describe('friendlyError', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('signale l’absence de réseau en priorité', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    expect(friendlyError(new Error('whatever'))).toMatch(/Pas de connexion/)
  })

  it('traduit une erreur réseau', () => {
    expect(friendlyError(new TypeError('Failed to fetch'))).toMatch(/serveur ne répond pas/)
  })

  it('traduit un refus d’accès', () => {
    expect(friendlyError({ code: '42501', message: 'new row violates row-level security policy' })).toMatch(/pas les droits/)
  })

  it('laisse passer les messages français de la base', () => {
    expect(friendlyError({ code: '42501', message: 'Seul le président peut changer un rôle' })).toBe(
      'Seul le président peut changer un rôle',
    )
    expect(friendlyError({ code: '22023', message: 'Invitation expirée ou déjà utilisée' })).toBe(
      'Invitation expirée ou déjà utilisée',
    )
  })

  it('traduit les erreurs de connexion par code', () => {
    expect(friendlyError({ message: 'For security purposes, you can only request this after 42 seconds.' })).toBe(
      'Patiente encore 42 secondes avant de redemander un code.',
    )
    expect(friendlyError({ message: 'Token has expired or is invalid' })).toMatch(/Code incorrect ou expiré/)
    expect(friendlyError({ message: 'Email rate limit exceeded' })).toMatch(/Trop d’e-mails/)
    expect(friendlyError({ message: 'Unable to validate email address: invalid format' })).toMatch(/adresse e-mail/)
  })

  it('explique les erreurs de mot de passe et de changement d’adresse', () => {
    expect(friendlyError({ code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' })).toMatch(/mot de passe incorrect/)
    expect(friendlyError({ code: 'same_password', status: 422, message: 'New password should be different' })).toMatch(/déjà ton mot de passe/)
    expect(friendlyError({ code: 'email_exists', status: 422, message: 'A user with this email address has already been registered' })).toMatch(/déjà utilisée/)
  })

  it('signale une panne d’envoi d’e-mail sans parler de droits', () => {
    expect(friendlyError({ status: 500, message: 'Error sending magic link email' })).toMatch(/n’a pas pu être envoyé/)
    expect(friendlyError({ status: 500, message: 'Error sending confirmation email' })).toMatch(/n’a pas pu être envoyé/)
    expect(friendlyError({ code: 'email_address_not_authorized', message: 'Email address not authorized' })).toMatch(/n’a pas pu être envoyé/)
  })

  it('traduit les contraintes de la base', () => {
    expect(friendlyError({ code: '23505', message: 'duplicate key' })).toBe('Cet élément existe déjà.')
    expect(friendlyError({ code: '23503', message: 'fk' })).toMatch(/encore utilisé/)
  })

  it('a un message par défaut', () => {
    expect(friendlyError('???')).toMatch(/Un souci est survenu/)
  })
})
