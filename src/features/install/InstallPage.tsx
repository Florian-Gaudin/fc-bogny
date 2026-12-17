import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  EllipsisVertical,
  IdCard,
  MessageCircle,
  Printer,
  Share,
  Share2,
  SquarePlus,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { QrCode } from '../../components/QrCode'
import { Button, Notice, Segmented } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { MODULES } from '../../config/modules'
import { appLink, copyText, shareOrCopy } from '../../lib/share'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { promptInstall, useInstallPrompt } from './installPrompt'
import { currentPlatform, type Platform } from './platform'
import styles from './InstallPage.module.css'

const BENEFITS: { icon: LucideIcon; text: string; module?: string }[] = [
  { icon: CalendarDays, text: 'Les prochains matchs, les horaires et les résultats' },
  { icon: Trophy, text: 'Les classements de toutes les équipes', module: '/classements' },
  { icon: ClipboardList, text: 'La compo du week-end, prête à partager en image', module: '/compo' },
  { icon: IdCard, text: 'Ta carte de membre, toujours dans ta poche', module: '/carte' },
]

type Guide = 'iphone' | 'android'

export function InstallPage() {
  const club = useClubIdentity()
  const { isStaff } = useAuth()
  const platform = useMemo(() => currentPlatform(), [])
  const installUrl = appLink('/installer')

  useEffect(() => {
    document.title = `Installer l’app · ${club.shortName}`
  }, [club.shortName])

  return (
    <div className={styles.page}>
      <section className={`${uiStyles.night} ${styles.hero}`} aria-labelledby="install-title">
        <ClubLogo height={132} className={styles.logo} alt={`Écusson du ${club.name}`} />
        <p className={styles.kicker}>Télécharger l’app</p>
        <h1 id="install-title" className={styles.title}>
          L’app du {club.name}
        </h1>
        <p className={styles.lead}>Gratuite, sans App Store ni Play Store : elle s’installe en quelques secondes.</p>
      </section>

      <ul className={styles.benefits}>
        {BENEFITS.map(({ icon: Icon, text, module }) => {
          const soon = module ? MODULES.find((m) => m.path === module)?.ready === false : false
          return (
            <li key={text}>
              <Icon size={20} aria-hidden="true" />
              <span>{text}</span>
              {soon && <span className={styles.soon}>bientôt</span>}
            </li>
          )
        })}
      </ul>

      <section className={styles.card} aria-labelledby="how-title">
        <h2 id="how-title" className={uiStyles.cardTitle}>
          Installer sur cet appareil
        </h2>
        <HowTo platform={platform} installUrl={installUrl} />
      </section>

      <OtherDevice />

      <ShareCard installUrl={installUrl} shortName={club.shortName} isStaff={isStaff} />
    </div>
  )
}

/* ---------- Instructions pour l'appareil utilisé ---------- */

function HowTo({ platform, installUrl }: { platform: Platform; installUrl: string }) {
  const { canPrompt, justInstalled } = useInstallPrompt()
  const [dismissed, setDismissed] = useState(false)

  if (platform.mode === 'installed' || justInstalled) {
    return (
      <div className={styles.installed}>
        <CheckCircle2 size={28} aria-hidden="true" />
        <div>
          <p className={styles.installedTitle}>L’app est déjà installée sur cet appareil</p>
          <p className={uiStyles.hint}>Ouvre-la depuis l’icône « FC Bogny » de ton écran d’accueil.</p>
        </div>
      </div>
    )
  }

  async function install() {
    const outcome = await promptInstall()
    if (outcome !== 'accepted') setDismissed(true)
  }

  const installButton = canPrompt && (
    <Button block onClick={() => void install()}>
      <Download size={20} aria-hidden="true" />
      Installer l’app
    </Button>
  )

  switch (platform.mode) {
    case 'ios-safari':
      return <IphoneSteps />
    case 'ios-other':
      return (
        <OpenElsewhere browser="Safari" installUrl={installUrl}>
          Sur iPhone, l’installation se fait depuis <strong>Safari</strong>. Copie le lien, ouvre Safari et colle-le dans la
          barre d’adresse.
          <span className={styles.aside}>Avec Chrome, le bouton Partager de la barre d’adresse propose aussi « Sur l’écran d’accueil ».</span>
        </OpenElsewhere>
      )
    case 'in-app': {
      const browser = platform.os === 'ios' ? 'Safari' : 'Chrome'
      return (
        <OpenElsewhere browser={browser} installUrl={installUrl}>
          Tu es dans le navigateur de {platform.inAppName ?? 'l’application'}, qui ne permet pas d’installer d’app. Touche{' '}
          <strong>⋯</strong> en haut à droite puis « Ouvrir dans {platform.os === 'ios' ? 'Safari' : 'le navigateur'} », ou copie le lien
          et colle-le dans {browser}.
        </OpenElsewhere>
      )
    }
    case 'android':
      return (
        <div className={styles.stack}>
          {installButton}
          {(!canPrompt || dismissed) && (
            <>
              {canPrompt ? null : <p className={uiStyles.hint}>Si le bouton n’apparaît pas, passe par le menu du navigateur :</p>}
              <AndroidSteps />
            </>
          )}
        </div>
      )
    default:
      return (
        <div className={styles.stack}>
          {installButton && (
            <>
              {installButton}
              <p className={uiStyles.hint}>L’app s’ouvrira dans sa propre fenêtre, comme un logiciel.</p>
            </>
          )}
          <div className={styles.qrBlock}>
            <QrCode value={installUrl} label="QR code vers la page d’installation" className={styles.qr} />
            <div>
              <p className={styles.qrTitle}>Scanne avec ton téléphone</p>
              <p className={uiStyles.hint}>Ouvre l’appareil photo et vise le code : la page d’installation s’ouvre sur ton téléphone.</p>
            </div>
          </div>
        </div>
      )
  }
}

function OpenElsewhere({ browser, installUrl, children }: { browser: string; installUrl: string; children: ReactNode }) {
  return (
    <div className={styles.stack}>
      <p>{children}</p>
      <CopyLinkButton url={installUrl} label={`Copier le lien pour ${browser}`} />
    </div>
  )
}

function CopyLinkButton({ url, label = 'Copier le lien', variant = 'primary' }: { url: string; label?: string; variant?: 'primary' | 'secondary' }) {
  const [copied, setCopied] = useState<boolean | null>(null)
  return (
    <>
      <Button block variant={variant} onClick={() => void copyText(url).then(setCopied)}>
        {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
        {copied ? 'Lien copié !' : label}
      </Button>
      {copied === false && <p className={uiStyles.hint}>Copie impossible ici : appuie longuement sur l’adresse ci-dessous. {url}</p>}
    </>
  )
}

/* ---------- Schémas pas à pas ---------- */

function Step({ n, visual, children }: { n: number; visual: ReactNode; children: ReactNode }) {
  return (
    <li className={styles.step}>
      <span className={styles.stepNum} aria-hidden="true">
        {n}
      </span>
      <span className={styles.stepText}>{children}</span>
      <span className={styles.stepVisual} aria-hidden="true">
        {visual}
      </span>
    </li>
  )
}

function IphoneSteps() {
  const { session } = useAuth()
  return (
    <>
    <ol className={styles.steps} aria-label="Installer sur iPhone en 3 étapes">
      <Step n={1} visual={<span className={styles.key}><Share size={22} /></span>}>
        Touche le bouton <strong>Partager</strong>, en bas de l’écran (en haut sur iPad).
      </Step>
      <Step
        n={2}
        visual={
          <span className={styles.menuRow}>
            Sur l’écran d’accueil <SquarePlus size={18} />
          </span>
        }
      >
        Fais défiler et choisis <strong>« Sur l’écran d’accueil »</strong>.
      </Step>
      <Step n={3} visual={<span className={styles.iosAdd}>Ajouter</span>}>
        Touche <strong>Ajouter</strong> en haut à droite. L’icône FC Bogny apparaît sur ton écran d’accueil.
      </Step>
    </ol>
    {session && (
      <p className={uiStyles.hint}>
        À la première ouverture, reconnecte-toi avec un nouveau code : sur iPhone, l’app installée ne reprend pas la connexion de Safari.
      </p>
    )}
    </>
  )
}

function AndroidSteps() {
  return (
    <ol className={styles.steps} aria-label="Installer sur Android en 3 étapes">
      <Step n={1} visual={<span className={styles.key}><EllipsisVertical size={22} /></span>}>
        Touche le menu <strong>⋮</strong> du navigateur (en haut à droite, en bas sur Samsung Internet).
      </Step>
      <Step
        n={2}
        visual={
          <span className={styles.menuRow}>
            <Download size={18} /> Installer l’application
          </span>
        }
      >
        Choisis <strong>« Installer l’application »</strong> ou <strong>« Ajouter à l’écran d’accueil »</strong>.
      </Step>
      <Step n={3} visual={<span className={styles.androidAdd}>Installer</span>}>
        Confirme avec <strong>Installer</strong>. L’icône FC Bogny apparaît avec tes autres applis.
      </Step>
    </ol>
  )
}

/** Pour aider quelqu'un d'autre (le président au club-house, par exemple). */
function OtherDevice() {
  const [guide, setGuide] = useState<Guide | null>(null)
  return (
    <details className={styles.other} onToggle={(e) => setGuide(e.currentTarget.open ? (guide ?? 'iphone') : null)}>
      <summary>Voir les étapes pour un autre téléphone</summary>
      {guide && (
        <div className={styles.stack}>
          <Segmented<Guide>
            label="Téléphone"
            value={guide}
            onChange={setGuide}
            options={[
              { value: 'iphone', label: 'iPhone' },
              { value: 'android', label: 'Android' },
            ]}
          />
          {guide === 'iphone' ? <IphoneSteps /> : <AndroidSteps />}
        </div>
      )}
    </details>
  )
}

/* ---------- Partage ---------- */

function ShareCard({ installUrl, shortName, isStaff }: { installUrl: string; shortName: string; isStaff: boolean }) {
  const [result, setResult] = useState<string | null>(null)
  const message = `Installe l’app du ${shortName} 📲 : ${installUrl}`

  async function share() {
    const r = await shareOrCopy({ title: `L’app du ${shortName}`, text: message })
    setResult(r === 'copied' ? 'Message copié : colle-le dans WhatsApp ou Messenger.' : r === 'failed' ? 'Partage impossible sur cet appareil.' : null)
  }

  return (
    <section className={styles.card} aria-labelledby="share-title">
      <h2 id="share-title" className={uiStyles.cardTitle}>
        Partager l’app
      </h2>
      <p className={uiStyles.hint}>Envoie le lien aux joueurs, aux parents et aux supporters.</p>
      <div className={styles.stack}>
        <Button block onClick={() => void share()}>
          <Share2 size={20} aria-hidden="true" />
          Partager l’app
        </Button>
        <a className={`${uiStyles.button} ${uiStyles.secondary} ${uiStyles.block}`} href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
          <MessageCircle size={20} aria-hidden="true" />
          Envoyer sur WhatsApp
        </a>
        <CopyLinkButton url={installUrl} variant="secondary" />
        {result && <Notice tone="success">{result}</Notice>}
        {isStaff && (
          <Link to="/installer/affiche" className={`${uiStyles.button} ${uiStyles.ghost} ${uiStyles.block}`}>
            <Printer size={20} aria-hidden="true" />
            Affiche à imprimer (QR code)
          </Link>
        )}
      </div>
    </section>
  )
}
