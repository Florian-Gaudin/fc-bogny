import { useAuth } from './authContext'
import { useProfilePhoto } from './photo'
import { initials } from './roles'
import styles from './Avatar.module.css'

/** Photo du compte connecté, à défaut ses initiales. */
export function Avatar({ size = 42, className = '' }: { size?: number; className?: string }) {
  const { user, profile } = useAuth()
  const { data: photo } = useProfilePhoto(user?.id)
  return (
    <span className={`${styles.avatar} ${className}`} style={{ width: size, height: size, fontSize: size * 0.43 }}>
      {photo ? <img src={photo} alt="" className={styles.photo} /> : initials({ ...profile, email: user?.email })}
    </span>
  )
}
