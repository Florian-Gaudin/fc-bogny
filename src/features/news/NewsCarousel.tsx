import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CalendarDays, Pause, Play } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { formatMatchDay, formatShortDay, formatTime } from '../../lib/dates'
import { newsImageUrl } from './api'
import { CATEGORY_LABELS, type News } from './logic'
import styles from './NewsCarousel.module.css'

const SLIDE_MS = 6000

/**
 * Actus en grand, une par une : défilement au doigt, avance automatique avec barres de progression.
 * L'avance s'arrête dès qu'on touche, et ne démarre pas si le téléphone demande moins d'animations.
 */
export function NewsCarousel({ news }: { news: News[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => news.length > 1 && !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false))
  const [visible, setVisible] = useState(false)

  const goTo = useCallback((i: number) => {
    const el = track.current
    const slide = el?.children[i] as HTMLElement | undefined
    if (!el || !slide) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    el.scrollTo({ left: slide.offsetLeft - (el.clientWidth - slide.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' })
  }, [])

  // Hors de l'écran, le carrousel ne tourne pas
  useEffect(() => {
    const el = track.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([e]) => setVisible(e!.isIntersecting), { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const running = playing && visible
  useEffect(() => {
    if (!running) return
    const id = window.setTimeout(() => goTo((index + 1) % news.length), SLIDE_MS)
    return () => window.clearTimeout(id)
  }, [running, index, news.length, goTo])

  function onScroll() {
    const el = track.current
    if (!el) return
    const middle = el.scrollLeft + el.clientWidth / 2
    let best = 0
    let distance = Infinity
    for (const [i, child] of [...el.children].entries()) {
      const slide = child as HTMLElement
      const offset = slide.offsetLeft + slide.offsetWidth / 2 - middle
      // Effet de profondeur : l'image glisse moins vite que sa carte
      slide.style.setProperty('--shift', String(Math.max(-1, Math.min(1, offset / el.clientWidth))))
      if (Math.abs(offset) < distance) {
        distance = Math.abs(offset)
        best = i
      }
    }
    setIndex(best)
  }

  return (
    <div className={styles.carousel} role="group" aria-roledescription="carrousel" aria-label="Dernières actus">
      <div ref={track} className={styles.track} onScroll={onScroll} onPointerDown={() => setPlaying(false)} onFocus={(e) => e.target.matches(':focus-visible') && setPlaying(false)}>
        {news.map((n, i) => (
          <Slide key={n.id} news={n} active={i === index} single={news.length === 1} />
        ))}
      </div>
      {news.length > 1 && (
        <div className={styles.controls}>
          <div className={styles.bars}>
            {news.map((n, i) => (
              <button key={n.id} type="button" aria-label={`Actu ${i + 1} sur ${news.length} : ${n.title}`} aria-current={i === index || undefined} onClick={() => { setPlaying(false); goTo(i) }}>
                <span
                  key={running && i === index ? `marche-${index}` : 'arret'}
                  className={i === index ? (running ? `${styles.fill} ${styles.running}` : `${styles.fill} ${styles.full}`) : styles.fill}
                  style={{ '--duration': `${SLIDE_MS}ms` } as CSSProperties}
                />
              </button>
            ))}
          </div>
          <button type="button" className={styles.toggle} aria-label={playing ? 'Arrêter le défilement' : 'Faire défiler'} onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          </button>
        </div>
      )}
    </div>
  )
}

function Slide({ news: n, active, single }: { news: News; active: boolean; single: boolean }) {
  const event = n.eventAt ? new Date(n.eventAt) : null
  return (
    <Link to={`/actus/${n.id}`} className={[styles.slide, active && styles.active, single && styles.single].filter(Boolean).join(' ')} draggable={false}>
      {n.coverPath ? (
        <img src={newsImageUrl(n.coverPath)} alt="" className={styles.image} draggable={false} decoding="async" />
      ) : (
        <span className={styles.noImage}>
          <ClubLogo height={150} alt="" />
        </span>
      )}
      <span className={styles.shade} aria-hidden="true" />
      {n.isExample && <span className={styles.example}>Exemple</span>}
      <span className={styles.caption}>
        <span className={styles.meta}>
          <span className={styles.category}>{CATEGORY_LABELS[n.category]}</span>
          {n.publishedAt && formatShortDay(new Date(n.publishedAt))}
        </span>
        <span className={styles.title}>{n.title}</span>
        {event ? (
          <span className={styles.event}>
            <CalendarDays size={16} aria-hidden="true" /> {formatMatchDay(event)}, {formatTime(event)}
          </span>
        ) : (
          <span className={styles.more}>
            Lire l’actu <ArrowRight size={16} aria-hidden="true" />
          </span>
        )}
      </span>
    </Link>
  )
}
