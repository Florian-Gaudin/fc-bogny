/** Pièces communes des faux écrans animés. */
import type { ReactNode } from 'react'
import { cx } from './demoSteps'
import s from './demos.module.css'

export function Row({ lead, title, sub, end, show = true }: { lead?: ReactNode; title: string; sub?: string; end?: ReactNode; show?: boolean }) {
  return (
    <li className={cx(s.row, !show && s.hidden)}>
      {lead}
      <span className={s.rowText}>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {end}
    </li>
  )
}

export const Dot = ({ children, tone = 'noir' }: { children: ReactNode; tone?: 'noir' | 'rouge' | 'ciel' | 'gris' }) => <span className={cx(s.dot, s[tone])}>{children}</span>
export const Pill = ({ children, tone }: { children: ReactNode; tone: 'ok' | 'non' | 'attente' | 'ciel' }) => <span className={cx(s.pill, s[tone])}>{children}</span>

export function Head({ title, sub, big }: { title: string; sub?: string; big?: ReactNode }) {
  return (
    <header className={s.head}>
      <span>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {big !== undefined && <span className={cx(s.big, 'num')}>{big}</span>}
    </header>
  )
}

export const Bar = ({ value, tone = 'rouge' }: { value: number; tone?: 'rouge' | 'ciel' | 'vert' }) => (
  <span className={s.bar}>
    <span className={s[`bar_${tone}`]} style={{ width: `${value}%` }} />
  </span>
)
