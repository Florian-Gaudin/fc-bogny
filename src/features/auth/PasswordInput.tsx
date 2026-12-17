import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '../../components/ui'
import styles from './Account.module.css'

type Props = Omit<ComponentProps<'input'>, 'type' | 'onChange' | 'value'> & { value: string; onChange: (value: string) => void }

/** Mot de passe avec un bouton pour l'afficher : évite d'avoir à le taper deux fois. */
export function PasswordInput({ value, onChange, ...props }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <span className={styles.password}>
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={72}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" className={styles.eye} aria-pressed={visible} aria-label="Afficher le mot de passe" onClick={() => setVisible((v) => !v)}>
        {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </span>
  )
}
