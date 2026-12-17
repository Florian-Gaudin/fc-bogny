/** Messages déjà rédigés en français par la base (fonctions et triggers du club). */
const DATABASE_MESSAGES = [
  'Seul le président',
  'Le club doit garder',
  'Invitation',
  'Réservé aux',
  'Connexion requise',
  'Profil introuvable',
  'Un dirigeant ne peut',
  'Membre introuvable',
  'Fiche introuvable',
  'Cette personne n',
  'Choisis au moins',
  'Ce compte est',
  'Impossible sur ton',
  'Quatre parents',
  'Import limité',
]

interface ErrorLike {
  message?: string
  code?: string
  status?: number
}

function asErrorLike(error: unknown): ErrorLike {
  if (error && typeof error === 'object') return error as ErrorLike
  return { message: String(error ?? '') }
}

/** Secondes à attendre avant de redemander un code (Supabase limite les envois à une même adresse), sinon null. */
export function retryAfterSeconds(error: unknown): number | null {
  const wait = /after ([0-9]+) seconds?/i.exec(asErrorLike(error).message ?? '')
  return wait ? Number(wait[1]) : null
}

/** Traduit une erreur technique en message compréhensible par tout le monde. */
export function friendlyError(error: unknown): string {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  if (!online) return 'Pas de connexion Internet. Les infos s’afficheront dès que le réseau revient.'

  const { message = '', code, status } = asErrorLike(error)

  if (DATABASE_MESSAGES.some((m) => message.startsWith(m))) return message

  // Connexion par e-mail (Supabase Auth)
  const wait = retryAfterSeconds(error)
  if (wait !== null) return `Patiente encore ${wait} secondes avant de redemander un code.`
  if (/email rate limit|over_email_send_rate_limit/i.test(message) || code === 'over_email_send_rate_limit') {
    return 'Trop d’e-mails envoyés pour le moment. Réessaie un peu plus tard.'
  }
  // Panne ou mauvais réglage du service d'envoi (SMTP) : la personne n'y peut rien
  if (/error sending .*(mail|otp)|email address not authorized/i.test(message) || code === 'email_address_not_authorized') {
    return 'L’e-mail n’a pas pu être envoyé. Réessaie plus tard ou préviens un dirigeant du club.'
  }
  if (/token has expired|invalid.*(otp|token)|otp_expired/i.test(message) || code === 'otp_expired') {
    return 'Code incorrect ou expiré. Vérifie les 6 chiffres ou demande un nouveau code.'
  }
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return 'Adresse ou mot de passe incorrect. Tu peux aussi recevoir un code par e-mail.'
  }
  if (code === 'user_banned' || /user is banned/i.test(message)) return 'Ton compte est suspendu. Contacte un dirigeant du club.'
  if (code === 'weak_password') return 'Ce mot de passe est trop simple : choisis-en un plus long.'
  if (code === 'same_password') return 'C’est déjà ton mot de passe actuel.'
  if (code === 'email_exists' || code === 'user_already_exists') return 'Cette adresse est déjà utilisée par un autre compte.'
  if (code === 'reauthentication_needed' || code === 'reauthentication_not_valid') {
    return 'Par sécurité, déconnecte-toi puis reconnecte-toi avec un code avant de faire ce changement.'
  }
  if (/invalid.*email|validate email/i.test(message) || code === 'email_address_invalid') {
    return 'Cette adresse e-mail ne semble pas valide.'
  }

  // Base de données
  if (code === '23505') return 'Cet élément existe déjà.'
  if (code === '23503') return 'Impossible : cet élément est encore utilisé ailleurs (par exemple des matchs liés à cette équipe).'
  if (code === '23514' || code === '22P02' || code === '22007') return 'Une des valeurs saisies n’est pas valide.'

  if (/failed to fetch|network|load failed|timeout/i.test(message)) {
    return 'Le serveur ne répond pas. Vérifie ta connexion et réessaie.'
  }
  if (status === 401 || status === 403 || code === '42501' || /jwt|permission|not authorized|row-level security/i.test(message)) {
    return 'Tu n’as pas les droits pour faire ça.'
  }
  return 'Un souci est survenu. Réessaie dans un instant.'
}
