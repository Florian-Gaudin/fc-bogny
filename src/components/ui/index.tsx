import { useId, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, ArrowLeft, CheckCircle2, Info } from 'lucide-react'
import { buttonClass, type ButtonVariant } from './styles'
import styles from './ui.module.css'

/* ---------- Boutons ---------- */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  block?: boolean
  small?: boolean
  loading?: boolean
}

export function Button({ variant = 'primary', block, small, loading, disabled, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, block, small)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Spinner({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.spinner} aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </div>
  )
}

/* ---------- Champs ---------- */

interface FieldProps {
  label: string
  hint?: string
  error?: string | null
  optional?: boolean
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}

export function Field({ label, hint, error, optional, children }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label} {optional && <span className={styles.optional}>(facultatif)</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={className ? `${styles.input} ${className}` : styles.input} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={className ? `${styles.input} ${className}` : styles.input} {...props} />
}

export function TextArea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={className ? `${styles.input} ${className}` : styles.input} {...props} />
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  const labelId = useId()
  return (
    <div className={styles.field}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>
      <div className={styles.segmented} role="radiogroup" aria-labelledby={labelId}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={styles.segment}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- Messages ---------- */

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error'; children: ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info
  const toneClass = tone === 'error' ? styles.errorNotice : styles[tone]
  return (
    <div className={`${styles.notice} ${toneClass}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={20} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

/* ---------- Mise en page ---------- */

export function Page({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>
}

export function PageHeader({ title, subtitle, back }: { title: string; subtitle?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <header className={`${styles.night} ${styles.pageHeader}`}>
      {back && (
        <Link to={back.to} className={styles.back}>
          <ArrowLeft size={18} aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <h1 className={styles.title}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </header>
  )
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.card}>
      {title && <h2 className={styles.cardTitle}>{title}</h2>}
      {children}
    </section>
  )
}

export function Badge({ tone, children }: { tone?: 'sky' | 'red'; children: ReactNode }) {
  const toneClass = tone === 'sky' ? styles.badgeSky : tone === 'red' ? styles.badgeRed : ''
  return <span className={`${styles.badge} ${toneClass}`}>{children}</span>
}


export { Sheet } from './Sheet'
