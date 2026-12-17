import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarPlus, MapPin, Newspaper, Pencil, Share2 } from 'lucide-react'
import { Badge, Button, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { formatMatchDay, formatTime } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { googleMapsUrl } from '../../lib/maps'
import { appLink, shareOrCopy } from '../../lib/share'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { buildIcs, downloadIcs } from '../matches/calendar'
import { newsImageUrl, useNews, useNewsItem } from './api'
import { CATEGORY_LABELS, type Category, type News } from './logic'
import styles from './News.module.css'
import { NewsBody } from './NewsBody'
import { NewsCard } from './NewsCard'

export function NewsListPage() {
  const { isStaff } = useAuth()
  const { data, isPending, isError, error } = useNews()
  const [category, setCategory] = useState<Category | null>(null)
  const present = (Object.keys(CATEGORY_LABELS) as Category[]).filter((c) => data?.some((n) => n.category === c))
  const shown = (data ?? []).filter((n) => !category || n.category === category)

  return (
    <Page>
      <PageHeader title="Actus" subtitle="La vie du club, match après match." />
      {isStaff && (
        <Link to="/admin/actus" className={buttonClass('secondary', true)}>
          <Newspaper size={20} aria-hidden="true" />
          Écrire et gérer les actus
        </Link>
      )}
      {isPending ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : (
        <>
          {present.length > 1 && (
            <div className={styles.tabs} role="group" aria-label="Catégorie">
              <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)}>
                Tout
              </button>
              {present.map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
                  {CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 ? <Notice>Pas encore d’actu. Reviens vite !</Notice> : shown.map((n) => <NewsCard key={n.id} news={n} />)}
        </>
      )}
    </Page>
  )
}

export function NewsArticlePage() {
  const { id = '' } = useParams()
  const { data, isPending, isError, error } = useNewsItem(id)
  const back = { to: '/actus', label: 'Actus' }
  if (isPending) return <Spinner />
  if (isError || !data) {
    return (
      <Page>
        <PageHeader title="Actu introuvable" back={back} />
        <Notice tone={isError ? 'error' : 'info'}>{isError ? friendlyError(error) : 'Cette actu n’existe plus, ou n’est pas encore publiée.'}</Notice>
      </Page>
    )
  }
  return <Article news={data} />
}

function Article({ news: n }: { news: News }) {
  const club = useClubIdentity()
  const { isStaff } = useAuth()
  const [shared, setShared] = useState<string | null>(null)
  const event = n.eventAt ? new Date(n.eventAt) : null

  useEffect(() => {
    document.title = `${n.title} · ${club.shortName}`
  }, [n.title, club.shortName])

  async function share() {
    const r = await shareOrCopy({ title: n.title, text: `${n.title} 👉 ${appLink(`/actus/${n.id}`)}` })
    setShared(r === 'copied' ? 'Lien copié.' : r === 'failed' ? 'Partage impossible sur cet appareil.' : null)
  }

  return (
    <Page>
      <PageHeader title={n.title} back={{ to: '/actus', label: 'Actus' }} />
      {n.isExample && <Notice>Actu d’exemple : seuls les dirigeants la voient. Elle montre ce que l’app sait faire ; supprime-la quand tu veux.</Notice>}
      <article className={styles.article}>
        {n.coverPath && <img src={newsImageUrl(n.coverPath)} alt={n.coverAlt ?? ''} className={styles.hero} />}
        <p className={styles.meta}>
          <Badge tone="sky">{CATEGORY_LABELS[n.category]}</Badge>
          {n.publishedAt && formatMatchDay(new Date(n.publishedAt))}
        </p>
        {(event || n.eventPlace) && (
          <div className={styles.eventBox}>
            {event && (
              <p className={styles.eventDate}>
                {formatMatchDay(event)} <span className="num">{formatTime(event)}</span>
              </p>
            )}
            {n.eventPlace && <p>{n.eventPlace}</p>}
            <div className={styles.eventActions}>
              {event && (
                <Button
                  small
                  variant="secondary"
                  onClick={() =>
                    downloadIcs(
                      'evenement.ics',
                      buildIcs([{ uid: `actu-${n.id}@fc-bogny`, title: n.title, start: event, end: new Date(event.getTime() + 3 * 3_600_000), location: n.eventPlace ?? '', description: '', url: appLink(`/actus/${n.id}`) }]),
                    )
                  }
                >
                  <CalendarPlus size={18} aria-hidden="true" />
                  Agenda
                </Button>
              )}
              {n.eventPlace && (
                <a className={buttonClass('secondary', false, true)} href={googleMapsUrl(n.eventPlace)} target="_blank" rel="noreferrer">
                  <MapPin size={18} aria-hidden="true" />Y aller
                </a>
              )}
            </div>
          </div>
        )}
        <NewsBody body={n.body} />
        {n.photos.length > 0 && (
          <ul className={styles.gallery} aria-label="Photos">
            {n.photos.map((p) => (
              <li key={p}>
                <a href={newsImageUrl(p)} target="_blank" rel="noreferrer" aria-label="Voir la photo en grand">
                  <img src={newsImageUrl(p)} alt="" loading="lazy" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </article>
      <Button block variant="secondary" onClick={() => void share()}>
        <Share2 size={20} aria-hidden="true" />
        Partager
      </Button>
      {shared && <Notice tone="success">{shared}</Notice>}
      {isStaff && (
        <div className={styles.staff}>
          <Link to={`/admin/actus/${n.id}/reseaux`} className={buttonClass('primary', true)}>
            <Share2 size={20} aria-hidden="true" />
            Publier sur les réseaux
          </Link>
          <Link to={`/admin/actus/${n.id}`} className={buttonClass('ghost', true)}>
            <Pencil size={18} aria-hidden="true" />
            Modifier l’actu
          </Link>
        </div>
      )}
    </Page>
  )
}
