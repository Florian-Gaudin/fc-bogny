import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { QrCode } from '../../components/QrCode'
import { Button, Page, PageHeader, Segmented } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { appLink } from '../../lib/share'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import styles from './PosterPage.module.css'

type Version = 'couleur' | 'nb'

/** Affiche A4 avec le QR code vers la page d'installation (club-house, buvette, carte de Noël). */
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
  const url = appLink('/installer')
  const shortUrl = url.replace(/^https?:\/\//, '')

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
        <p className={uiStyles.hint}>Le même QR code peut servir sur une carte ou un flyer : il mène à la page d’installation.</p>
      </div>

      <div className={styles.preview}>
        <article className={`${styles.poster} ${version === 'nb' ? styles.bw : styles.color}`} data-print aria-label="Aperçu de l’affiche">
          <header className={styles.top}>
            <span className={styles.band} aria-hidden="true" />
            <ClubLogo height={240} className={styles.logo} alt="" />
          </header>
          <div className={styles.body}>
            <p className={styles.club}>{club.name}</p>
            <h2 className={styles.title}>Téléchargez l’app du club</h2>
            <div className={styles.qrFrame}>
              <QrCode value={url} label={`QR code vers ${shortUrl}`} className={styles.qr} />
            </div>
            <p className={styles.scan}>Scannez avec l’appareil photo de votre téléphone</p>
            <p className={styles.features}>Prochains matchs · Résultats · Classements · Compo · Carte de membre</p>
            <p className={styles.url}>{shortUrl}</p>
          </div>
        </article>
      </div>
    </Page>
  )
}
