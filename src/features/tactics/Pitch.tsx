import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { shortName, type Lineup, type Player } from './logic'
import styles from './Pitch.module.css'

/** Terrain vertical : on attaque vers le haut. Repère SVG 100 × 110 (proportions de l'image exportée). */
const PITCH_W = 100
const PITCH_H = 110
const MARGIN = 3
const toSvgY = (y: number) => MARGIN + (y / 100) * (PITCH_H - 2 * MARGIN)
const fromSvgY = (y: number) => ((y - MARGIN) / (PITCH_H - 2 * MARGIN)) * 100

/** Au-delà de ce déplacement (en unités du terrain), un appui devient un glisser. */
const DRAG_THRESHOLD = 1.2

interface PitchProps {
  lineup: Lineup
  players: Map<string, Player>
  onTap: (slotIndex: number) => void
  onMove: (slotIndex: number, x: number, y: number) => void
}

export function Pitch({ lineup, players, onTap, onMove }: PitchProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ index: number; startX: number; startY: number; moved: boolean; stopScroll: (e: TouchEvent) => void } | null>(null)
  const [live, setLive] = useState<{ index: number; x: number; y: number } | null>(null)

  function toPitch(e: ReactPointerEvent): { x: number; y: number } | null {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return { x: p.x, y: fromSvgY(p.y) }
  }

  function down(e: ReactPointerEvent<SVGGElement>, index: number) {
    if (e.button !== 0) return
    const p = toPitch(e)
    if (!p) return
    e.currentTarget.setPointerCapture(e.pointerId)
    // iOS : empêche la page de défiler pendant qu'on déplace un joueur
    const stopScroll = (te: TouchEvent) => te.preventDefault()
    window.addEventListener('touchmove', stopScroll, { passive: false })
    drag.current = { index, startX: p.x, startY: p.y, moved: false, stopScroll }
  }

  function move(e: ReactPointerEvent<SVGGElement>) {
    const d = drag.current
    const p = d && toPitch(e)
    if (!d || !p) return
    if (!d.moved && Math.hypot(p.x - d.startX, toSvgY(p.y) - toSvgY(d.startY)) < DRAG_THRESHOLD) return
    d.moved = true
    setLive({ index: d.index, x: Math.min(96, Math.max(4, p.x)), y: Math.min(97, Math.max(3, p.y)) })
  }

  function end(e: ReactPointerEvent<SVGGElement>, cancelled = false) {
    const d = drag.current
    if (!d) return
    window.removeEventListener('touchmove', d.stopScroll)
    drag.current = null
    const p = toPitch(e)
    setLive(null)
    if (cancelled) return
    if (d.moved && p) onMove(d.index, p.x, p.y)
    else if (!d.moved) onTap(d.index)
  }

  return (
    <svg ref={svgRef} viewBox={`0 0 ${PITCH_W} ${PITCH_H}`} className={styles.pitch} role="group" aria-label={`Terrain, formation ${lineup.formation}`}>
      <PitchMarkings />
      {lineup.slots.map((slot, i) => {
        const pos = live?.index === i ? live : slot
        const player = slot.playerId ? players.get(slot.playerId) : undefined
        const label = player ? `${player.number ?? ''} ${player.name}`.trim() : `Place libre : ${slot.role}`
        return (
          <g
            key={i}
            className={live?.index === i ? `${styles.token} ${styles.dragging}` : styles.token}
            transform={`translate(${pos.x} ${toSvgY(pos.y)})`}
            onPointerDown={(e) => down(e, i)}
            onPointerMove={move}
            onPointerUp={(e) => end(e)}
            onPointerCancel={(e) => end(e, true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onTap(i)
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`${slot.role} — ${label}${player && lineup.captainId === player.id ? ', capitaine' : ''}`}
          >
            {/* Zone de prise plus large que le pion, pour le doigt */}
            <circle r={7.5} className={styles.hit} />
            {player ? (
              <>
                <circle r={4.6} className={styles.shirt} />
                <text className={styles.number} dy="0.36em">
                  {player.number ?? player.name.charAt(0).toUpperCase()}
                </text>
                <PlayerLabel text={shortName(player.name)} />
                {lineup.captainId === player.id && (
                  <g transform="translate(3.6 -3.6)">
                    <circle r={1.9} className={styles.captain} />
                    <text className={styles.captainText} dy="0.36em">
                      C
                    </text>
                  </g>
                )}
              </>
            ) : (
              <>
                <circle r={4.6} className={styles.empty} />
                <text className={styles.role} dy="0.36em">
                  {slot.role}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function PlayerLabel({ text }: { text: string }) {
  const width = Math.min(26, 2.2 + text.length * 1.55)
  return (
    <g transform="translate(0 7.4)">
      <rect x={-width / 2} y={-1.9} width={width} height={3.8} rx={1.2} className={styles.labelBg} />
      <text className={styles.label} dy="0.36em">
        {text}
      </text>
    </g>
  )
}

/** Tracé du terrain (repère 100 × 110). */
export function PitchMarkings() {
  const top = MARGIN
  const bottom = PITCH_H - MARGIN
  const mid = PITCH_H / 2
  return (
    <g aria-hidden="true">
      <rect width={PITCH_W} height={PITCH_H} className={styles.grass} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} y={top + (i * (bottom - top)) / 8} width={PITCH_W} height={(bottom - top) / 16} className={styles.stripe} />
      ))}
      <g className={styles.lines}>
        <rect x={MARGIN} y={top} width={PITCH_W - 2 * MARGIN} height={bottom - top} />
        <line x1={MARGIN} y1={mid} x2={PITCH_W - MARGIN} y2={mid} />
        <circle cx={50} cy={mid} r={9} />
        <circle cx={50} cy={mid} r={0.6} className={styles.spot} />
        {/* Surfaces : en haut (adverse) et en bas (la nôtre) */}
        <rect x={21} y={top} width={58} height={16} />
        <rect x={36} y={top} width={28} height={5.5} />
        <circle cx={50} cy={top + 11} r={0.6} className={styles.spot} />
        <path d={`M 41.5 ${top + 16} A 9 9 0 0 0 58.5 ${top + 16}`} />
        <rect x={21} y={bottom - 16} width={58} height={16} />
        <rect x={36} y={bottom - 5.5} width={28} height={5.5} />
        <circle cx={50} cy={bottom - 11} r={0.6} className={styles.spot} />
        <path d={`M 41.5 ${bottom - 16} A 9 9 0 0 1 58.5 ${bottom - 16}`} />
      </g>
    </g>
  )
}
