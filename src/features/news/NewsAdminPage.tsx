import { useState } from 'react'
import { Link } from 'react-router'
import { PenLine, Share2 } from 'lucide-react'
import { Badge, Notice, Page, PageHeader, Segmented, Spinner } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { RequireStaff } from '../auth/guards'
import { newsImageUrl, useAllNews } from './api'
import { CATEGORY_LABELS, newsState, type NewsState } from './logic'
import styles from './News.module.css'

const STATE_LABELS: Record<NewsState, string> = { exemple: 'Exemple', brouillon: 'Brouillon', programmee: 'Programmée', publiee: 'En ligne' }

export function Component() {
  return (
    <RequireStaff>
      <NewsAdmin />
    </RequireStaff>
  )
}

function NewsAdmin() {
  const { data, isPending, isError, error } = useAllNews()
  const now = useNow(60_000)
  const [view, setView] = useState<'toutes' | 'en-ligne' | 'a-finir'>('toutes')
  const shown = (data ?? []).filter((n) => {
    const s = newsState(n, now)
    return view === 'toutes' || (view === 'en-ligne' ? s === 'publiee' : s === 'brouillon' || s === 'programmee')
  })

  return (
    <Page>
      <PageHeader title="Gérer les actus" subtitle="Écris-les depuis ton téléphone, puis partage-les sur les réseaux." back={{ to: '/admin', label: 'Administration' }} />
      <Link to="/admin/actus/nouvelle" className={buttonClass('primary', true)}>
        <PenLine size={20} aria-hidden="true" />
        Écrire une actu
      </Link>
      {isPending ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : (
        <>
          <Segmented
            label="Afficher"
            value={view}
            onChange={setView}
            options={[
              { value: 'toutes', label: 'Toutes' },
              { value: 'en-ligne', label: 'En ligne' },
              { value: 'a-finir', label: 'À finir' },
            ]}
          />
          {shown.length === 0 ? (
            <Notice>Aucune actu ici.</Notice>
          ) : (
            <ul className={styles.adminList}>
              {shown.map((n) => {
                const state = newsState(n, now)
                return (
                  <li key={n.id}>
                    <Link to={`/admin/actus/${n.id}`} className={styles.adminItem}>
                      <span className={styles.thumb}>{n.coverPath && <img src={newsImageUrl(n.coverPath)} alt="" loading="lazy" />}</span>
                      <span className={styles.text}>
                        <span className={styles.adminTitle}>{n.title}</span>
                        <span className={styles.meta}>
                          <Badge tone={state === 'publiee' ? 'sky' : undefined}>{STATE_LABELS[state]}</Badge>
                          {CATEGORY_LABELS[n.category]}
                          {n.publishedAt && ` · ${formatShortDay(new Date(n.publishedAt))}`}
                        </span>
                      </span>
                    </Link>
                    <Link to={`/admin/actus/${n.id}/reseaux`} className={styles.iconLink} aria-label={`Publier « ${n.title} » sur les réseaux`}>
                      <Share2 size={18} aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
          <p className={uiStyles.hint}>Les exemples ne sont visibles que des dirigeants. Supprime-les quand tu n’en as plus besoin.</p>
        </>
      )}
    </Page>
  )
}
