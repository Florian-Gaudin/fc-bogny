import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { useAuth } from '../auth/authContext'
import { useNews } from './api'
import { NewsCarousel } from './NewsCarousel'

const MAX = 5

/** Accueil, au-dessus des prochains matchs : les dernières actus en carrousel. */
export function ClubLife() {
  const { isStaff } = useAuth()
  const { data } = useNews()
  const news = data ?? []
  if (news.length === 0 && !isStaff) return null

  return (
    <section aria-labelledby="club-life-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="club-life-title" className={uiStyles.sectionTitle}>
          La vie du club
        </h2>
        {news.length > 0 && (
          <Link to="/actus" className={uiStyles.sectionLink}>
            Toutes les actus
          </Link>
        )}
      </div>
      {news.length > 0 ? (
        <NewsCarousel news={news.slice(0, MAX)} />
      ) : (
        <Link to="/admin/actus/nouvelle" className={buttonClass('secondary', true)}>
          <Plus size={20} aria-hidden="true" />
          Publier la première actu
        </Link>
      )}
    </section>
  )
}
