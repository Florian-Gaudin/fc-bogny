import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Heart, Plus, Send, Share2, ShieldCheck, X } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { Notice, Spinner } from '../../components/ui'
import { friendlyError } from '../../lib/errors'
import { shareOrCopy } from '../../lib/share'
import { keepPunctuation } from '../../lib/text'
import { useAccounts } from '../accounts/api'
import { useAuth } from '../auth/authContext'
import { displayName } from '../auth/roles'
import { useClubIdentity } from '../club/api'
import { readDraft, saveWishlist, useWishlists, writeDraft, type Wishlist } from './api'
import { DEMOS } from './demoMap'
import styles from './GiftPage.module.css'
import { FIELD, IDEAS, ROLES, ideaById, picksText, swapPicks, type IdeaRole } from './ideas'

/** Ouvert à tous : sans compte, on compose son onze et on se connecte pour l'envoyer. */
export function Component() {
  const { loading, user } = useAuth()
  const { data, isPending } = useWishlists(Boolean(user))
  if (loading || (user && isPending)) return <Spinner />
  if (!user) return <Gift userId={null} saved={readDraft()} others={[]} />
  // Sans réseau, la visite reste possible : seuls les choix ne s'enregistrent pas
  const saved = data?.find((w) => w.profileId === user.id) ?? null
  return <Gift userId={user.id} saved={saved ?? readDraft()} others={(data ?? []).filter((w) => w.profileId !== user.id && w.sentAt)} />
}

type Scene = 'entree' | 'idees' | 'onze'

/** Le vestiaire des idées : on regarde, on garde, on compose son onze. */
function Gift({ userId, saved, others }: { userId: string | null; saved: Wishlist | null; others: Wishlist[] }) {
  const club = useClubIdentity()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // Retour de connexion : on revient droit sur le onze à envoyer
  const [scene, setScene] = useState<Scene>(() => (params.has('onze') ? 'onze' : 'entree'))
  const [role, setRole] = useState<IdeaRole | null>(null)
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState<string[]>(saved?.picks ?? [])
  const [note, setNote] = useState(saved?.note ?? '')
  const [sent, setSent] = useState(Boolean(saved?.sentAt))
  const [error, setError] = useState<string | null>(null)

  const ideas = role ? IDEAS.filter((i) => i.roles.includes(role)) : IDEAS

  useEffect(() => {
    document.title = `Le vestiaire des idées · ${club.shortName}`
  }, [club.shortName])

  // Chaque scène commence en haut de l'écran
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [scene])

  // Enregistrement discret des choix, pour reprendre plus tard
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = window.setTimeout(() => {
      writeDraft(picks, note)
      if (userId) void saveWishlist(userId, picks, note, false).catch(() => undefined)
    }, 800)
    return () => window.clearTimeout(t)
  }, [picks, note, userId])

  async function send() {
    setError(null)
    if (!userId) {
      writeDraft(picks, note)
      void navigate(`/connexion?retour=${encodeURIComponent('/vestiaire?onze')}`)
      return
    }
    try {
      await saveWishlist(userId, picks, note, true)
      await queryClient.invalidateQueries({ queryKey: ['wishlists'] })
      setSent(true)
    } catch (err) {
      setError(friendlyError(err))
    }
  }

  const next = () => (index + 1 < ideas.length ? setIndex(index + 1) : setScene('onze'))

  return (
    <div className={styles.room}>
      {scene === 'entree' && (
        <Entrance
          role={role}
          count={ideas.length}
          kept={picks.length}
          others={others}
          onRole={setRole}
          onEnter={() => {
            setIndex(0)
            setScene('idees')
          }}
          onEleven={() => setScene('onze')}
        />
      )}
      {scene === 'idees' && (
        <Stories
          ideas={ideas}
          index={index}
          picks={picks}
          onIndex={setIndex}
          onQuit={() => setScene('entree')}
          onEleven={() => setScene('onze')}
          onAnswer={(id, want) => {
            setPicks((p) => (want ? (p.includes(id) ? p : [...p, id]) : p.filter((x) => x !== id)))
            setSent(false)
            next()
          }}
        />
      )}
      {scene === 'onze' && (
        <Eleven
          picks={picks}
          note={note}
          sent={sent}
          signedIn={Boolean(userId)}
          error={error}
          onPicks={(p) => {
            setPicks(p)
            setSent(false)
          }}
          onNote={(n) => {
            setNote(n)
            setSent(false)
          }}
          onSend={() => void send()}
          onBack={() => {
            setIndex(0)
            setScene('idees')
          }}
        />
      )}
    </div>
  )
}

/* ---------- 1. L'entrée ---------- */

function Entrance({ role, count, kept, others, onRole, onEnter, onEleven }: { role: IdeaRole | null; count: number; kept: number; others: Wishlist[]; onRole: (r: IdeaRole | null) => void; onEnter: () => void; onEleven: () => void }) {
  return (
    <section className={styles.entrance} aria-labelledby="gift-title">
      <ClubLogo height={150} alt="" className={styles.logo} />
      <p className={styles.kicker}>La suite s’écrit avec toi</p>
      <h1 id="gift-title" className={styles.huge}>
        Le vestiaire des idées
      </h1>
      <p className={styles.lead}>{IDEAS.length} idées pour le club. Regarde-les vivre, garde celles qui te plaisent, et compose ton onze.</p>
      <div className={styles.roles} role="group" aria-label="Voir les idées pour">
        <button type="button" aria-pressed={role === null} onClick={() => onRole(null)}>
          Tout
        </button>
        {ROLES.map((r) => (
          <button key={r} type="button" aria-pressed={role === r} onClick={() => onRole(r)}>
            {r}
          </button>
        ))}
      </div>
      <button type="button" className={styles.main} onClick={onEnter}>
        Entrer : {count} idées
        <ArrowRight size={20} aria-hidden="true" />
      </button>
      {kept > 0 && (
        <button type="button" className={styles.soft} onClick={onEleven}>
          Voir mon onze ({kept} idée{kept > 1 ? 's' : ''})
        </button>
      )}
      {others.length > 0 && <Received lists={others} />}
      <Link to="/" className={styles.leave}>
        Retour à l’app
      </Link>
    </section>
  )
}

/** Les onze envoyés par les autres dirigeants. */
function Received({ lists }: { lists: Wishlist[] }) {
  const accounts = useAccounts()
  return (
    <div className={styles.received}>
      {lists.map((w) => {
        const author = accounts.data?.find((a) => a.id === w.profileId)
        return (
          <details key={w.profileId}>
            <summary>Le onze de {author ? displayName(author) : 'un dirigeant'}</summary>
            <ol>
              {w.picks.map((id) => (
                <li key={id}>{ideaById(id)?.title}</li>
              ))}
            </ol>
            {w.note && <p>« {w.note} »</p>}
          </details>
        )
      })}
    </div>
  )
}

/* ---------- 2. Les idées, une par une ---------- */

interface StoriesProps {
  ideas: typeof IDEAS
  index: number
  picks: string[]
  onIndex: (i: number) => void
  onQuit: () => void
  onEleven: () => void
  onAnswer: (id: string, want: boolean) => void
}

function Stories({ ideas, index, picks, onIndex, onQuit, onEleven, onAnswer }: StoriesProps) {
  const idea = ideas[index]!
  const Demo = DEMOS[idea.id]!
  const start = useRef<{ x: number; y: number } | null>(null)
  const kept = picks.includes(idea.id)

  const go = (d: -1 | 1) => {
    const to = index + d
    if (to >= ideas.length) onEleven()
    else if (to >= 0) onIndex(to)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section
      className={styles.stories}
      aria-label={`Idée ${index + 1} sur ${ideas.length}`}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerUp={(e) => {
        const from = start.current
        start.current = null
        if (!from) return
        const dx = e.clientX - from.x
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - from.y) * 1.5) go(dx < 0 ? 1 : -1)
      }}
      onPointerCancel={() => {
        start.current = null
      }}
    >
      <div className={styles.progress} aria-hidden="true">
        {ideas.map((i, k) => (
          <i key={i.id} className={k < index ? styles.past : k === index ? styles.now : undefined} />
        ))}
      </div>
      <div className={styles.storyTop}>
        <button type="button" className={styles.round} aria-label="Quitter" onClick={onQuit}>
          <X size={22} aria-hidden="true" />
        </button>
        <span className="num">
          {index + 1} / {ideas.length}
        </span>
        <button type="button" className={styles.soft} onClick={onEleven}>
          Mon onze ({picks.length})
        </button>
      </div>

      <div key={idea.id} className={styles.story}>
        <p className={styles.tags}>
          {idea.roles.map((r) => (
            <span key={r}>{r}</span>
          ))}
        </p>
        <h2 className={styles.ideaTitle}>{keepPunctuation(idea.title)}</h2>
        <p className={styles.lead}>{keepPunctuation(idea.pitch)}</p>
        <div className={styles.demo} aria-hidden="true">
          <Demo />
        </div>
      </div>

      <div className={styles.answers}>
        <button type="button" className={styles.round} aria-label="Idée précédente" disabled={index === 0} onClick={() => go(-1)}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <button type="button" className={styles.later} onClick={() => onAnswer(idea.id, false)}>
          Plus tard
        </button>
        <button type="button" className={kept ? `${styles.want} ${styles.kept}` : styles.want} onClick={() => onAnswer(idea.id, true)}>
          <Heart size={20} aria-hidden="true" fill={kept ? 'currentColor' : 'none'} />
          {kept ? 'Gardée' : 'Je la veux'}
        </button>
      </div>
    </section>
  )
}

/* ---------- 3. Le onze ---------- */

/** 4-3-3 : l'attaque d'abord, car les premières idées sont construites en premier. */
const SPOTS: [number, number][] = [
  [50, 11],
  [19, 16],
  [81, 16],
  [50, 34],
  [21, 41],
  [79, 41],
  [36, 60],
  [64, 60],
  [13, 66],
  [87, 66],
]

interface ElevenProps {
  picks: string[]
  note: string
  sent: boolean
  signedIn: boolean
  error: string | null
  onPicks: (picks: string[]) => void
  onNote: (note: string) => void
  onSend: () => void
  onBack: () => void
}

function Eleven({ picks, note, sent, signedIn, error, onPicks, onNote, onSend, onBack }: ElevenProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [shared, setShared] = useState<string | null>(null)

  function tap(i: number) {
    if (!picks[i]) return
    if (selected === null) setSelected(i)
    else {
      onPicks(swapPicks(picks, selected, i))
      setSelected(null)
    }
  }

  async function share() {
    const r = await shareOrCopy({ title: 'Mon onze de départ', text: picksText(picks, note) })
    setShared(r === 'copied' ? 'Texte copié.' : r === 'failed' ? 'Partage impossible sur cet appareil.' : null)
  }

  const bench = picks.slice(FIELD)
  const current = selected === null ? undefined : ideaById(picks[selected]!)

  return (
    <section className={styles.eleven} aria-labelledby="eleven-title">
      <h1 id="eleven-title" className={styles.ideaTitle}>
        Ton onze de départ
      </h1>
      <p className={styles.lead}>
        {picks.length === 0
          ? 'Ton équipe est vide : retourne au vestiaire et garde les idées qui te plaisent.'
          : current
            ? `« ${current.short} » est sélectionnée : touche une autre idée pour les échanger.`
            : 'L’attaque sera construite en premier. Touche deux idées pour les échanger.'}
      </p>

      <div className={styles.pitch}>
        {SPOTS.map(([x, y], i) => {
          const idea = picks[i] ? ideaById(picks[i]) : undefined
          const Icon = idea?.icon ?? Plus
          return (
            <button
              key={i}
              type="button"
              className={[styles.token, !idea && styles.empty, selected === i && styles.selected].filter(Boolean).join(' ')}
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 60}ms` }}
              aria-label={idea ? `${i + 1}. ${idea.title}` : 'Place libre : choisir des idées'}
              aria-pressed={idea ? selected === i : undefined}
              onClick={() => (idea ? tap(i) : onBack())}
            >
              <i>
                <Icon size={21} aria-hidden="true" />
              </i>
              <span>{idea?.short ?? 'Libre'}</span>
            </button>
          )
        })}
        <span className={`${styles.token} ${styles.keeper}`} style={{ left: '50%', top: '86%' }}>
          <i>
            <ShieldCheck size={21} aria-hidden="true" />
          </i>
          <span>Vie privée</span>
        </span>
      </div>
      <p className={styles.keeperNote}>Le gardien est imposé : la protection des données des familles passe avant tout.</p>

      {bench.length > 0 && (
        <div className={styles.bench}>
          <h2>Sur le banc</h2>
          <div>
            {bench.map((id, k) => (
              <button key={id} type="button" aria-pressed={selected === FIELD + k} onClick={() => tap(FIELD + k)}>
                {ideaById(id)?.short}
              </button>
            ))}
          </div>
        </div>
      )}
      {current && (
        <button
          type="button"
          className={styles.soft}
          onClick={() => {
            onPicks(picks.filter((_, i) => i !== selected))
            setSelected(null)
          }}
        >
          <X size={18} aria-hidden="true" /> Retirer « {current.short} »
        </button>
      )}

      <label className={styles.note}>
        Une idée à toi ? Un mot ?
        <textarea rows={3} maxLength={1000} value={note} placeholder="Il manque…" onChange={(e) => onNote(e.target.value)} />
      </label>

      {error && <Notice tone="error">{error}</Notice>}
      {sent ? (
        <div className={styles.sent} role="status">
          <span className={styles.confetti} aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <strong>C’est envoyé !</strong>
          <span>Ton onze est arrivé. Tu peux encore le changer.</span>
        </div>
      ) : (
        <button type="button" className={styles.main} disabled={picks.length === 0} onClick={onSend}>
          <Send size={20} aria-hidden="true" />
          {signedIn ? 'Envoyer mon onze' : 'Me connecter pour l’envoyer'}
        </button>
      )}
      <button type="button" className={styles.soft} disabled={picks.length === 0} onClick={() => void share()}>
        <Share2 size={18} aria-hidden="true" /> Partager par WhatsApp ou SMS
      </button>
      {shared && <p className={styles.lead}>{shared}</p>}
      <button type="button" className={styles.soft} onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" /> Revoir les idées
      </button>
      <Link to="/" className={styles.leave}>
        Retour à l’app
      </Link>
    </section>
  )
}
