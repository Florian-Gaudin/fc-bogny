import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, ExternalLink, Gift, PartyPopper } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { useAuth } from '../auth/authContext'
import { useBuvetteAccess } from '../buvette/access'
import { useClubIdentity } from '../club/api'
import styles from '../gift/GiftPage.module.css'
import { StoryDeck } from '../gift/StoryDeck'
import { DEMOS } from './demoMap'
import { AUDIENCE_LABELS, featuresFor, markTourDone } from './features'

type Scene = 'entree' | 'visite' | 'fin'

/** La visite de l'app : ce qui existe déjà, en histoires, avec de quoi l'essayer tout de suite. */
export function Component() {
  const club = useClubIdentity()
  const { session, isStaff, role } = useAuth()
  const hasBuvette = useBuvetteAccess() === 'oui'
  const features = featuresFor({
    signedIn: Boolean(session),
    isStaff,
    isCoach: role === 'coach',
    hasBuvette,
  })
  const [scene, setScene] = useState<Scene>('entree')
  const [index, setIndex] = useState(0)

  useEffect(() => {
    document.title = `La visite · ${club.shortName}`
  }, [club.shortName])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [scene])

  function finish() {
    markTourDone()
    setScene('fin')
  }

  const items = features.map((f) => ({
    id: f.id,
    title: f.title,
    pitch: f.pitch,
    tags: [AUDIENCE_LABELS[f.audience]],
    Demo: DEMOS[f.id]!,
  }))
  const current = features[Math.min(index, features.length - 1)]!

  return (
    <div className={styles.room}>
      {scene === 'entree' && (
        <section className={styles.entrance} aria-labelledby="tour-title">
          <ClubLogo height={150} alt="" className={styles.logo} />
          <p className={styles.kicker}>Ton app en deux minutes</p>
          <h1 id="tour-title" className={styles.huge}>
            La visite
          </h1>
          <p className={styles.lead}>
            {features.length} choses que l’app du {club.shortName} sait déjà faire{session ? ' pour toi' : ''}. Regarde-les en action, et essaie celles qui te plaisent.
          </p>
          <button
            type="button"
            className={styles.main}
            onClick={() => {
              setIndex(0)
              setScene('visite')
            }}
          >
            Commencer
            <ArrowRight size={20} aria-hidden="true" />
          </button>
          <Link to="/" className={styles.leave}>
            Retour à l’app
          </Link>
        </section>
      )}

      {scene === 'visite' && (
        <StoryDeck
          items={items}
          index={index}
          onIndex={setIndex}
          onQuit={() => setScene('entree')}
          onEnd={finish}
          corner={
            <button type="button" className={styles.soft} onClick={finish}>
              Passer
            </button>
          }
          answers={(go) => (
            <>
              <button type="button" className={styles.round} aria-label="Précédent" disabled={index === 0} onClick={() => go(-1)}>
                <ArrowLeft size={22} aria-hidden="true" />
              </button>
              <Link to={current.to} className={styles.later} onClick={markTourDone}>
                Essayer
                <ExternalLink size={18} aria-hidden="true" />
              </Link>
              <button type="button" className={styles.want} onClick={() => go(1)}>
                {index + 1 < items.length ? 'Suivant' : 'Terminer'}
                <ArrowRight size={20} aria-hidden="true" />
              </button>
            </>
          )}
        />
      )}

      {scene === 'fin' && (
        <section className={styles.entrance} aria-labelledby="tour-end">
          <PartyPopper size={72} aria-hidden="true" className={styles.logo} />
          <h1 id="tour-end" className={styles.huge}>
            Tu as fait le tour
          </h1>
          <p className={styles.lead}>La suite, c’est toi qui la choisis : garde tes idées préférées et compose ton onze.</p>
          <Link to="/vestiaire" className={styles.main}>
            <Gift size={20} aria-hidden="true" />
            Composer mon onze d’idées
          </Link>
          <button
            type="button"
            className={styles.soft}
            onClick={() => {
              setIndex(0)
              setScene('visite')
            }}
          >
            Revoir la visite
          </button>
          <Link to="/" className={styles.leave}>
            Retour à l’accueil
          </Link>
        </section>
      )}
    </div>
  )
}
