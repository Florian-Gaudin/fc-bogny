import { useEffect, useRef, type ComponentType, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { keepPunctuation } from '../../lib/text'
import styles from './GiftPage.module.css'

export interface StoryItem {
  id: string
  title: string
  pitch: string
  tags: readonly string[]
  Demo: ComponentType
}

interface StoryDeckProps {
  items: StoryItem[]
  index: number
  onIndex: (i: number) => void
  onQuit: () => void
  /** Après la dernière histoire. */
  onEnd: () => void
  /** Bouton en haut à droite. */
  corner: ReactNode
  /** Barre de réponse, avec de quoi reculer ou avancer. */
  answers: (go: (d: -1 | 1) => void) => ReactNode
}

/** Histoires plein écran, une par une : barres de progression, glisser du doigt, flèches du clavier. */
export function StoryDeck({ items, index, onIndex, onQuit, onEnd, corner, answers }: StoryDeckProps) {
  const item = items[index]!
  const Demo = item.Demo
  const start = useRef<{ x: number; y: number } | null>(null)

  const go = (d: -1 | 1) => {
    const to = index + d
    if (to >= items.length) onEnd()
    else if (to >= 0) onIndex(to)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section
      className={styles.stories}
      aria-label={`${index + 1} sur ${items.length}`}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerUp={(e) => {
        const from = start.current
        start.current = null
        if (!from) return
        const dx = e.clientX - from.x
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - from.y) * 1.5) go(dx < 0 ? 1 : -1)
      }}
      onPointerCancel={() => {
        start.current = null
      }}
    >
      <div className={styles.progress} aria-hidden="true">
        {items.map((i, k) => (
          <i key={i.id} className={k < index ? styles.past : k === index ? styles.now : undefined} />
        ))}
      </div>
      <div className={styles.storyTop}>
        <button type="button" className={styles.round} aria-label="Quitter" onClick={onQuit}>
          <X size={22} aria-hidden="true" />
        </button>
        <span className="num">
          {index + 1} / {items.length}
        </span>
        {corner}
      </div>

      <div key={item.id} className={styles.story}>
        <p className={styles.tags}>
          {item.tags.map((r) => (
            <span key={r}>{r}</span>
          ))}
        </p>
        <h2 className={styles.ideaTitle}>{keepPunctuation(item.title)}</h2>
        <p className={styles.lead}>{keepPunctuation(item.pitch)}</p>
        <div className={styles.demo} aria-hidden="true">
          <Demo />
        </div>
      </div>

      <div className={styles.answers}>{answers(go)}</div>
    </section>
  )
}
