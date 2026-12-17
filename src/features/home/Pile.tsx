import { useLayoutEffect, useRef, type ReactNode } from 'react'
import styles from './Pile.module.css'

/** Écart entre deux titres empilés en haut de l'écran : le même pour toutes les cartes. */
const STEP = 52
/** Hauteur de la coupe oblique : collée, elle passe sous l'en-tête, sans laisser voir le fond. */
const SLANT = 28

export type PileTone = 'clair' | 'rouge' | 'noir' | 'ciel'

/**
 * Pile de cartes obliques : en défilant, chaque carte glisse sur la précédente,
 * dont le titre reste visible en haut. Les cartes sont faites pour tenir à l'écran ;
 * sur un très petit téléphone, une carte trop haute ne colle qu'une fois son bas
 * atteint : rien n'est jamais caché.
 */
export function Pile({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const pile = ref.current
    if (!pile) return
    const cards = () => [...pile.querySelectorAll<HTMLElement>(':scope > [data-card]')]

    const layout = () => {
      const head = document.querySelector('header')?.getBoundingClientRect().bottom ?? 56
      const nav = document.querySelector('nav[aria-label="Navigation principale"]')?.getBoundingClientRect().top ?? window.innerHeight
      const list = cards()
      list.forEach((card, i) => {
        const slot = head - SLANT + i * STEP
        const inner = card.firstElementChild as HTMLElement | null
        if (i === list.length - 1) {
          // La dernière carte descend jusqu'en bas de la page : en fin de défilement,
          // elle s'arrête à sa place, comme les autres, sans fond visible après elle
          if (inner) inner.style.minHeight = `${Math.max(0, Math.round(window.innerHeight - slot))}px`
          card.style.top = `${Math.round(slot)}px`
          return
        }
        // Une carte qui était la dernière pendant le chargement reprend sa taille
        if (inner) inner.style.minHeight = ''
        card.style.top = `${Math.round(Math.min(slot, nav - 12 - card.offsetHeight))}px`
      })
    }
    // La carte recouverte s'efface un peu : l'œil va sur la nouvelle
    const dim = () => {
      const list = cards()
      list.forEach((card, i) => {
        const next = list[i + 1]
        const covered = next !== undefined && next.getBoundingClientRect().top - card.getBoundingClientRect().top < 150
        card.toggleAttribute('data-under', covered)
      })
    }

    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(dim)
    }
    const onResize = () => {
      layout()
      dim()
    }
    const observer = new ResizeObserver(onResize)
    observer.observe(pile)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    onResize()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div ref={ref} className={styles.pile}>
      {children}
    </div>
  )
}

interface PileCardProps {
  id: string
  title: ReactNode
  tone: PileTone
  /** Lien ou bouton à droite du titre. */
  action?: ReactNode
  children: ReactNode
}

export function PileCard({ id, title, tone, action, children }: PileCardProps) {
  return (
    <section data-card className={`${styles.card} ${styles[tone]}`} aria-labelledby={id}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id={id} className={styles.title}>
            {/* Toucher un titre empilé ramène à sa carte */}
            <button type="button" onClick={(e) => reveal(e.currentTarget.closest<HTMLElement>('[data-card]'))}>
              {title}
            </button>
          </h2>
          {action}
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </section>
  )
}

function reveal(card: HTMLElement | null) {
  if (!card) return
  // Position de la carte hors pile, mesurée sans affichage intermédiaire
  card.style.position = 'static'
  const natural = card.getBoundingClientRect().top + window.scrollY
  card.style.position = ''
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({
    top: natural - parseFloat(card.style.top || '0'),
    behavior: reduce ? 'auto' : 'smooth',
  })
}
