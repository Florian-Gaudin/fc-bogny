import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { QrCode } from '../../components/QrCode'
import { Button, Field, Input, Page, PageHeader, Segmented } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { appLink } from '../../lib/share'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import styles from './PosterPage.module.css'

type Version = 'couleur' | 'nb'
type Kind = 'club' | 'cadeau'

/**
 * Affiches A4 avec QR code : celle du club (vers la page d'installation) et une version personnelle,
 * à offrir (vers la connexion, adresse préremplie). Rien de ce qui est saisi ici n'est enregistré.
 */
export function Component() {
  return (
    <RequireStaff>
      <Poster />
    </RequireStaff>
  )
}

function Poster() {
  const club = useClubIdentity()
  const [version, setVersion] = useState<Version>('couleur')
  const [kind, setKind] = useState<Kind>('club')
  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [signature, setSignature] = useState('')
  const gift = kind === 'cadeau'
  const loginPath = email.trim() ? `/connexion?${new URLSearchParams({ retour: '/', email: email.trim().toLowerCase() })}` : '/connexion?retour=/'
  const url = gift ? appLink(loginPath) : appLink('/installer')
  const shortUrl = (gift ? appLink('/').replace(/#.*$/, '') : url).replace(/^https?:\/\//, '')

  useEffect(() => {
    document.title = `Affiche · ${club.shortName}`
  }, [club.shortName])

  return (
    <Page>
      <div className={styles.controls}>
        <PageHeader
          title="Affiche à imprimer"
          subtitle="Format A4, à coller au club-house et à la buvette. Pour un PDF : « Imprimer », puis « Enregistrer au format PDF »."
          back={{ to: '/installer', label: 'Installer l’app' }}
        />
        <Segmented<Kind>
          label="Affiche"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'club', label: 'Pour le club' },
            { value: 'cadeau', label: 'À offrir' },
          ]}
        />
        {gift && (
          <>
            <Field label="Prénom">{(a) => <Input {...a} value={firstName} maxLength={30} autoComplete="off" onChange={(e) => setFirstName(e.target.value)} />}</Field>
            <Field label="Son adresse e-mail" hint="Elle sera déjà remplie quand la personne scannera le QR code. Elle n’est pas enregistrée ici.">
              {(a) => <Input {...a} type="email" value={email} maxLength={120} autoComplete="off" onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <Field label="Signature (facultatif)" hint="Par exemple : Ton Secret Santa">
              {(a) => <Input {...a} value={signature} maxLength={50} autoComplete="off" onChange={(e) => setSignature(e.target.value)} />}
            </Field>
          </>
        )}
        <Segmented<Version>
          label="Version"
          value={version}
          onChange={setVersion}
          options={[
            { value: 'couleur', label: 'Couleur' },
            { value: 'nb', label: 'Noir et blanc' },
          ]}
        />
        <Button block onClick={() => window.print()}>
          <Printer size={20} aria-hidden="true" />
          Imprimer ou enregistrer en PDF
        </Button>
        {!gift && <p className={uiStyles.hint}>Le même QR code peut servir sur une carte ou un flyer : il mène à la page d’installation.</p>}
      </div>

      <div className={styles.preview}>
        <article className={`${styles.poster} ${version === 'nb' ? styles.bw : styles.color} ${gift ? styles.gift : ''}`} data-print aria-label="Aperçu de l’affiche">
          <header className={styles.top}>
            <span className={styles.band} aria-hidden="true" />
            <ClubLogo height={240} className={styles.logo} alt="" />
          </header>
          <div className={styles.body}>
            <p className={styles.club}>{club.name}</p>
            <h2 className={styles.title}>
              {gift ? (
                <>
                  {firstName.trim() || 'Président'},<br />
                  ton club t’attend
                </>
              ) : (
                'Téléchargez l’app du club'
              )}
            </h2>
            <div className={styles.qrFrame}>
              <QrCode value={url} label={`QR code vers ${shortUrl}`} className={styles.qr} />
            </div>
            {gift ? (
              <>
                <ol className={styles.steps}>
                  <li>Scanne le code avec l’appareil photo de ton téléphone.</li>
                  <li>Touche « Recevoir mon code »{email.trim() && <>&nbsp;: il arrive sur {email.trim().toLowerCase()}</>}.</li>
                  <li>Tape les 6 chiffres. Rien reçu&nbsp;? Regarde dans les indésirables.</li>
                </ol>
                {signature.trim() && <p className={styles.signature}>{signature.trim()}</p>}
              </>
            ) : (
              <>
                <p className={styles.scan}>Scannez avec l’appareil photo de votre téléphone</p>
                <p className={styles.features}>Prochains matchs · Résultats · Classements · Compo · Carte de membre</p>
              </>
            )}
            <p className={styles.url}>{shortUrl}</p>
          </div>
        </article>
      </div>
    </Page>
  )
}
