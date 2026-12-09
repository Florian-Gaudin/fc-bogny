import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarCheck, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { uiStyles } from '../../components/ui/styles'
import { env } from '../../config/env'
import { friendlyError } from '../../lib/errors'
import { MatchCard } from '../matches/MatchCard'
import { useUpcomingMatches, type MatchWithTeam } from '../matches/api'
import styles from './UpcomingMatches.module.css'

export function UpcomingMatches() {
  const { data: matches, isPending, isError, error, refetch, isRefetching } = useUpcomingMatches()
  const count = matches?.length ?? 0
  const title = count > 1 ? 'Prochains matchs' : 'Prochain match'

  return (
    <section className={styles.section} aria-labelledby="upcoming-title">
      {isPending ? (
        <>
          <h2 id="upcoming-title" className={`${uiStyles.sectionTitle} ${styles.title}`}>{title}</h2>
          <div className={styles.card}>
            <div className={styles.skeleton} aria-busy="true" aria-label="Chargement des prochains matchs" />
          </div>
        </>
      ) : isError ? (
        <>
          <h2 id="upcoming-title" className={`${uiStyles.sectionTitle} ${styles.title}`}>{title}</h2>
          <div className={`${styles.card} ${styles.state}`} role="alert">
            <p>{friendlyError(error)}</p>
            <button type="button" className={styles.retry} onClick={() => void refetch()} disabled={isRefetching}>
              <RefreshCw size={18} aria-hidden="true" />
              Réessayer
            </button>
          </div>
        </>
      ) : count === 0 ? (
        <>
          <h2 id="upcoming-title" className={`${uiStyles.sectionTitle} ${styles.title}`}>{title}</h2>
          <p className={`${styles.card} ${styles.state}`}>Aucun match programmé pour le moment.</p>
        </>
      ) : (
        <MatchCarousel matches={matches ?? []} title={title} />
      )}
      {env.hasBackend && (
        <Link to="/calendrier" className={styles.subscribe}>
          <CalendarCheck size={18} aria-hidden="true" />
          Recevoir tous les matchs dans mon agenda
        </Link>
      )}
    </section>
  )
}

function MatchCarousel({ matches, title }: { matches: MatchWithTeam[]; title: string }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const multiple = matches.length > 1

  const onScroll = useCallback(() => {
    const track = trackRef.current
    const first = track?.children[0] as HTMLElement | undefined
    if (!track || !first) return
    const step = first.offsetWidth + parseFloat(getComputedStyle(track).columnGap || '0')
    setIndex(Math.min(matches.length - 1, Math.max(0, Math.round(track.scrollLeft / step))))
  }, [matches.length])

  const goTo = (i: number) => {
    const track = trackRef.current
    const slide = track?.children[i] as HTMLElement | undefined
    if (!track || !slide) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const padding = parseFloat(getComputedStyle(track).paddingLeft || '0')
    track.scrollTo({ left: slide.offsetLeft - padding, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className={styles.header}>
        <h2 id="upcoming-title" className={`${uiStyles.sectionTitle} ${styles.title}`}>{title}</h2>
        {multiple && (
          <div className={styles.controls}>
            <span className={styles.counter} aria-live="polite">
              {index + 1} / {matches.length}
            </span>
            <button type="button" className={styles.arrow} onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Match précédent">
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.arrow}
              onClick={() => goTo(index + 1)}
              disabled={index === matches.length - 1}
              aria-label="Match suivant"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        className={multiple ? `${styles.track} ${styles.multiple}` : styles.track}
        onScroll={multiple ? onScroll : undefined}
        role={multiple ? 'region' : undefined}
        aria-roledescription={multiple ? 'carrousel' : undefined}
        aria-label={multiple ? 'Prochains matchs, faire glisser pour voir les suivants' : undefined}
        tabIndex={multiple ? 0 : undefined}
      >
        {matches.map((match, i) => (
          <article
            key={match.id}
            className={styles.slide}
            aria-roledescription={multiple ? 'diapositive' : undefined}
            aria-label={multiple ? `Match ${i + 1} sur ${matches.length}` : undefined}
          >
            <MatchCard match={match} />
          </article>
        ))}
      </div>

      {multiple && (
        <div className={styles.dots} aria-hidden="true">
          {matches.map((m, i) => (
            <span key={m.id} className={i === index ? `${styles.dot} ${styles.dotActive}` : styles.dot} />
          ))}
        </div>
      )}
    </>
  )
}
