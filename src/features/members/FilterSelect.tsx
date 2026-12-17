import styles from './Members.module.css'

/** Filtre compact ; entouré quand il est actif. Le premier choix est la valeur par défaut. */
export function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (value: string) => void }) {
  return (
    <label className={value !== options[0]?.[0] ? `${styles.filter} ${styles.filterOn}` : styles.filter}>
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}
