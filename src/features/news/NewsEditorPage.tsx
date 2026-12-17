import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Eye, ImagePlus, Send, Trash2, X } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Select, Spinner, TextArea } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay, parisDateTimeToDate, toParisInputs } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import { matchOutcome, usePastMatches } from '../matches/api'
import { deleteNews, newsImageUrl, removeImages, saveNews, uploadImage, useNewsItem, useRefreshNews } from './api'
import { CATEGORY_LABELS, EVENT_DRAFT, newsState, resultDraft, type Category, type Draft, type News } from './logic'
import styles from './News.module.css'
import { NewsBody } from './NewsBody'

const BACK = { to: '/admin/actus', label: 'Gérer les actus' }
const MAX_PHOTOS = 12

export function Component() {
  return (
    <RequireStaff>
      <EditorRoute />
    </RequireStaff>
  )
}

function EditorRoute() {
  const { id = '' } = useParams()
  const isNew = id === 'nouvelle'
  const item = useNewsItem(isNew ? '' : id)
  if (isNew) return <Editor key="nouvelle" news={null} />
  if (item.isPending) return <Spinner />
  if (item.isError || !item.data) {
    return (
      <Page>
        <PageHeader title="Actu introuvable" back={BACK} />
        <Notice tone={item.isError ? 'error' : 'info'}>{item.isError ? friendlyError(item.error) : 'Cette actu a été supprimée.'}</Notice>
      </Page>
    )
  }
  return <Editor key={item.data.id} news={item.data} />
}

type When = 'maintenant' | 'programmer'

function Editor({ news }: { news: News | null }) {
  const navigate = useNavigate()
  const refresh = useRefreshNews()
  const now = useNow(60_000)
  const event = news?.eventAt ? toParisInputs(new Date(news.eventAt)) : { date: '', time: '' }
  const planned = news && newsState(news, now) === 'programmee' ? toParisInputs(new Date(news.publishedAt!)) : null

  const [title, setTitle] = useState(news?.title ?? '')
  const [category, setCategory] = useState<Category>(news?.category ?? 'vie-du-club')
  const [body, setBody] = useState(news?.body ?? '')
  const [cover, setCover] = useState(news?.coverPath ?? null)
  const [coverAlt, setCoverAlt] = useState(news?.coverAlt ?? '')
  const [photos, setPhotos] = useState(news?.photos ?? [])
  const [eventDate, setEventDate] = useState(event.date)
  const [eventTime, setEventTime] = useState(event.time)
  const [eventPlace, setEventPlace] = useState(news?.eventPlace ?? '')
  const [pinned, setPinned] = useState(news?.pinned ?? false)
  const [consent, setConsent] = useState(news?.imageConsent ?? false)
  const [when, setWhen] = useState<When>(planned ? 'programmer' : 'maintenant')
  const [planDate, setPlanDate] = useState(planned?.date ?? '')
  const [planTime, setPlanTime] = useState(planned?.time ?? '18:00')
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState<'image' | 'brouillon' | 'publier' | 'supprimer' | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Images retirées : effacées du stockage seulement une fois l'actu enregistrée
  const removed = useRef<string[]>([])

  const live = news !== null && newsState(news, now) === 'publiee'
  const hasImages = cover !== null || photos.length > 0

  async function addImages(files: FileList | null, target: 'cover' | 'photos') {
    if (!files?.length) return
    setBusy('image')
    setError(null)
    try {
      if (target === 'cover') {
        const path = await uploadImage(files[0]!)
        if (cover) removed.current.push(cover)
        setCover(path)
      } else {
        for (const file of [...files].slice(0, MAX_PHOTOS - photos.length)) {
          const path = await uploadImage(file)
          setPhotos((p) => [...p, path])
        }
      }
      // Nouvelle image : l'accord doit être confirmé à nouveau
      setConsent(false)
    } catch (err) {
      setError(`Image non envoyée. ${friendlyError(err)}`)
    } finally {
      setBusy(null)
    }
  }

  function apply(draft: Draft) {
    if (body.trim() && !window.confirm('Remplacer le texte déjà écrit ?')) return
    setTitle(draft.title)
    setCategory(draft.category)
    setBody(draft.body)
  }

  async function save(publish: boolean) {
    setError(null)
    if (!title.trim()) {
      setError('Donne un titre à ton actu.')
      return
    }
    if (publish && hasImages && !consent) {
      setError('Confirme d’abord l’accord des personnes visibles sur les photos.')
      return
    }
    let publishedAt: string | null = news?.publishedAt ?? null
    let eventAt: string | null = null
    try {
      if (eventDate) eventAt = parisDateTimeToDate(eventDate, eventTime || '12:00').toISOString()
      if (publish) {
        if (when === 'programmer') publishedAt = parisDateTimeToDate(planDate, planTime).toISOString()
        // Une actu déjà en ligne garde sa date
        else if (!live) publishedAt = new Date().toISOString()
      }
    } catch {
      setError('Vérifie les dates et les heures.')
      return
    }
    setBusy(publish ? 'publier' : 'brouillon')
    try {
      const id = await saveNews(news?.id ?? null, {
        title,
        category,
        body,
        coverPath: cover,
        coverAlt,
        photos,
        eventAt,
        eventPlace,
        status: publish ? 'publie' : 'brouillon',
        publishedAt,
        pinned,
        imageConsent: consent,
      })
      await removeImages(removed.current)
      removed.current = []
      await refresh()
      void navigate(publish && when === 'maintenant' ? `/admin/actus/${id}/reseaux` : '/admin/actus', { replace: true })
    } catch (err) {
      setError(friendlyError(err))
      setBusy(null)
    }
  }

  async function remove() {
    if (!news) return
    setBusy('supprimer')
    try {
      await deleteNews(news)
      await refresh()
      void navigate('/admin/actus', { replace: true })
    } catch (err) {
      setError(friendlyError(err))
      setBusy(null)
    }
  }

  return (
    <Page>
      <PageHeader title={news ? 'Modifier l’actu' : 'Nouvelle actu'} back={BACK} />
      {news?.isExample && <Notice>C’est un exemple : même publié, il reste visible des dirigeants seulement.</Notice>}

      {!news && <Templates onPick={apply} />}

      <Card title="L’actu">
        <Field label="Titre">{(a) => <Input {...a} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Catégorie">
          {(a) => (
            <Select {...a} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Texte" hint="Laisse une ligne vide entre deux paragraphes. Commence une ligne par « - » pour une liste, entoure de ** pour mettre en **gras**.">
          {(a) => <TextArea {...a} rows={10} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} />}
        </Field>
        <Button variant="ghost" block aria-expanded={preview} onClick={() => setPreview((v) => !v)}>
          <Eye size={18} aria-hidden="true" />
          {preview ? 'Masquer l’aperçu' : 'Voir l’aperçu'}
        </Button>
        {preview && (
          <div className={styles.preview}>
            <p className={styles.title}>{title || 'Sans titre'}</p>
            <NewsBody body={body} />
          </div>
        )}
      </Card>

      <Card title="Photos">
        {cover ? (
          <div className={styles.coverEdit}>
            <img src={newsImageUrl(cover)} alt="" />
            <button
              type="button"
              aria-label="Retirer la photo principale"
              onClick={() => {
                removed.current.push(cover)
                setCover(null)
              }}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <FileButton label={cover ? 'Changer la photo principale' : 'Photo principale ou affiche'} busy={busy === 'image'} onFiles={(f) => void addImages(f, 'cover')} />
        {cover && (
          <Field label="Description de l’image" optional hint="Lue à voix haute aux personnes malvoyantes.">
            {(a) => <Input {...a} value={coverAlt} maxLength={200} onChange={(e) => setCoverAlt(e.target.value)} />}
          </Field>
        )}
        {photos.length > 0 && (
          <ul className={styles.gallery}>
            {photos.map((p) => (
              <li key={p}>
                <img src={newsImageUrl(p)} alt="" />
                <button
                  type="button"
                  aria-label="Retirer cette photo"
                  onClick={() => {
                    removed.current.push(p)
                    setPhotos((list) => list.filter((x) => x !== p))
                  }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {photos.length < MAX_PHOTOS && <FileButton label="Ajouter d’autres photos" multiple busy={busy === 'image'} onFiles={(f) => void addImages(f, 'photos')} />}
        {hasImages && (
          <label className={styles.consent}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              {news?.isExample
                ? 'Exemple réservé aux dirigeants : je ne le diffuserai pas sans l’accord du photographe et des personnes visibles.'
                : 'J’ai l’accord des personnes reconnaissables, et celui des parents pour les mineurs.'}
            </span>
          </label>
        )}
      </Card>

      <Card title="Date et lieu">
        <p className={uiStyles.hint}>Pour un événement : loto, tournoi, repas, stage…</p>
        <div className={uiStyles.grid2}>
          <Field label="Date" optional>
            {(a) => <Input {...a} type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />}
          </Field>
          <Field label="Heure">{(a) => <Input {...a} type="time" value={eventTime} disabled={!eventDate} onChange={(e) => setEventTime(e.target.value)} />}</Field>
        </div>
        <Field label="Lieu" optional>
          {(a) => <Input {...a} value={eventPlace} maxLength={120} placeholder="Salle des fêtes, Bogny-sur-Meuse" onChange={(e) => setEventPlace(e.target.value)} />}
        </Field>
      </Card>

      <Card title="Publication">
        <label className={styles.consent}>
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          <span>Garder en haut de l’accueil{eventDate ? ' jusqu’à l’événement' : ''}</span>
        </label>
        {!live && (
          <Field label="Quand ?">
            {(a) => (
              <Select {...a} value={when} onChange={(e) => setWhen(e.target.value as When)}>
                <option value="maintenant">Tout de suite</option>
                <option value="programmer">Plus tard, à une date choisie</option>
              </Select>
            )}
          </Field>
        )}
        {when === 'programmer' && !live && (
          <div className={uiStyles.grid2}>
            <Field label="Jour">{(a) => <Input {...a} type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />}</Field>
            <Field label="Heure">{(a) => <Input {...a} type="time" value={planTime} onChange={(e) => setPlanTime(e.target.value)} />}</Field>
          </div>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        <Button block loading={busy === 'publier'} disabled={busy !== null} onClick={() => void save(true)}>
          <Send size={20} aria-hidden="true" />
          {live ? 'Enregistrer' : when === 'programmer' ? 'Programmer' : 'Publier'}
        </Button>
        <Button block variant="secondary" loading={busy === 'brouillon'} disabled={busy !== null} onClick={() => void save(false)}>
          {live ? 'Retirer de l’app (brouillon)' : 'Garder en brouillon'}
        </Button>
        {news &&
          (confirm ? (
            <Notice tone="error">
              Supprimer cette actu et ses photos ?
              <span className={styles.confirm}>
                <Button small variant="danger" loading={busy === 'supprimer'} onClick={() => void remove()}>
                  Oui, supprimer
                </Button>
                <Button small variant="ghost" onClick={() => setConfirm(false)}>
                  Annuler
                </Button>
              </span>
            </Notice>
          ) : (
            <Button block variant="ghost" disabled={busy !== null} onClick={() => setConfirm(true)}>
              <Trash2 size={18} aria-hidden="true" />
              Supprimer
            </Button>
          ))}
      </Card>
    </Page>
  )
}

/** Évite la page blanche : un résultat récent ou un événement. */
function Templates({ onPick }: { onPick: (draft: Draft) => void }) {
  const club = useClubIdentity()
  const past = usePastMatches()
  const results = (past.data ?? []).filter((m) => m.status === 'joue' && matchOutcome(m) !== null).slice(0, 15)
  return (
    <Card title="Partir d’un modèle">
      <Select
        aria-label="Raconter un résultat"
        value=""
        onChange={(e) => {
          const match = results.find((m) => String(m.id) === e.target.value)
          if (match) onPick(resultDraft(match, club.shortName))
        }}
      >
        <option value="">Raconter un résultat…</option>
        {results.map((m) => (
          <option key={m.id} value={m.id}>
            {m.team?.name} {m.score_for}–{m.score_against} {m.opponent} ({formatShortDay(new Date(m.kickoff_at))})
          </option>
        ))}
      </Select>
      <Button variant="secondary" block onClick={() => onPick(EVENT_DRAFT)}>
        Annoncer un événement
      </Button>
    </Card>
  )
}

function FileButton({ label, multiple, busy, onFiles }: { label: string; multiple?: boolean; busy: boolean; onFiles: (files: FileList | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button variant="secondary" block loading={busy} onClick={() => input.current?.click()}>
        <ImagePlus size={20} aria-hidden="true" />
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        aria-label={label}
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </>
  )
}
