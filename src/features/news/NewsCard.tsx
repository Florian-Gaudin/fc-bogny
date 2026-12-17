import { Link } from 'react-router'
import { CalendarDays } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { formatShortDay } from '../../lib/dates'
import { newsImageUrl } from './api'
import { CATEGORY_LABELS, eventLine, excerpt, type News } from './logic'
import styles from './News.module.css'

function Cover({ news }: { news: News }) {
  return (
    <span className={styles.cover}>
      {news.coverPath ? <img src={newsImageUrl(news.coverPath)} alt="" loading="lazy" decoding="async" /> : <ClubLogo height={96} alt="" />}
      {news.isExample && <span className={styles.example}>Exemple</span>}
    </span>
  )
}

/** Carte de la page Actus. */
export function NewsCard({ news }: { news: News }) {
  const event = eventLine(news)
  return (
    <Link to={`/actus/${news.id}`} className={styles.card}>
      <Cover news={news} />
      <span className={styles.text}>
        <span className={styles.meta}>
          <span className={styles.category}>{CATEGORY_LABELS[news.category]}</span>
          {news.publishedAt && formatShortDay(new Date(news.publishedAt))}
        </span>
        <span className={styles.title}>{news.title}</span>
        {event ? (
          <span className={styles.event}>
            <CalendarDays size={15} aria-hidden="true" /> {event}
          </span>
        ) : (
          <span className={styles.excerpt}>{excerpt(news.body)}</span>
        )}
      </span>
    </Link>
  )
}
