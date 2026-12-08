import styles from './ui.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

/** Classes d'un bouton, réutilisables sur un lien (<Link className={buttonClass()}>). */
export function buttonClass(variant: ButtonVariant = 'primary', block = false, small = false): string {
  return [styles.button, styles[variant], block && styles.block, small && styles.small].filter(Boolean).join(' ')
}

export const uiStyles = styles
