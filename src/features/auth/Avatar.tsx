import { useAuth } from './authContext'
import styles from './Avatar.module.css'
import { useProfilePhoto } from './photo'
import { initials } from './roles'

interface PersonAvatarProps {
  photo?: string | null
  person: { first_name?: string | null; last_name?: string | null; email?: string | null }
  size?: number
  className?: string
}

/** Photo d'une personne, à défaut ses initiales. */
export function PersonAvatar({ photo, person, size = 42, className = '' }: PersonAvatarProps) {
  return (
    <span className={`${styles.avatar} ${className}`} style={{ width: size, height: size, fontSize: size * 0.43 }}>
      {photo ? <img src={photo} alt="" className={styles.photo} /> : initials(person)}
    </span>
  )
}

/** Avatar du compte connecté. */
export function Avatar({ size, className }: { size?: number; className?: string }) {
  const { user, profile } = useAuth()
  const { data: photo } = useProfilePhoto(user?.id)
  return <PersonAvatar photo={photo} person={{ ...profile, email: user?.email }} size={size} className={className} />
}
