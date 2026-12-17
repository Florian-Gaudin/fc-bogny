import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BadgeCheck, ChevronRight, Coffee, FileSpreadsheet, Link2, Search } from 'lucide-react'
import { Badge, Button, Input, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { downloadCsv } from '../../lib/csv'
import { formatShortDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { PersonAvatar } from '../auth/Avatar'
import { RequireStaff } from '../auth/guards'
import { useMemberPhotos } from '../auth/photo'
import { ROLES, ROLE_LABELS, displayName } from '../auth/roles'
import { setCardValid } from '../card/api'
import { FilterSelect } from '../members/FilterSelect'
import styles from '../members/Members.module.css'
import { setBuvetteAccess, useAccounts, useRefreshAccounts } from './api'
import { NO_FILTERS, accountRows, canAdminAccount, canUseBuvette, filterAccounts, isCardValid, type Account, type AccountFilters } from './logic'

export function Component() {
  return (
    <RequireStaff>
      <Accounts />
    </RequireStaff>
  )
}

const PARAMS: Record<keyof AccountFilters, string> = { search: 'q', role: 'role', card: 'carte', state: 'etat', access: 'acces', sort: 'tri' }

function readFilters(params: URLSearchParams): AccountFilters {
  const f = { ...NO_FILTERS } as Record<keyof AccountFilters, string>
  for (const key of Object.keys(PARAMS) as (keyof AccountFilters)[]) f[key] = params.get(PARAMS[key]) ?? NO_FILTERS[key]
  return f as AccountFilters
}

function Accounts() {
  const { user, role } = useAuth()
  const now = useNow(60 * 60_000)
  const [params, setParams] = useSearchParams()
  const accounts = useAccounts()
  const photos = useMemberPhotos()
  const refresh = useRefreshAccounts()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const filters = readFilters(params)

  const set = (patch: Partial<AccountFilters>) => {
    const next = { ...filters, ...patch }
    const query = new URLSearchParams()
    for (const key of Object.keys(PARAMS) as (keyof AccountFilters)[]) if (next[key] !== NO_FILTERS[key]) query.set(PARAMS[key], next[key])
    setParams(query, { replace: true })
    // Une action groupée ne doit jamais toucher un compte qu'on ne voit plus
    setSelected(new Set())
  }

  if (accounts.isPending) return <Spinner />
  const header = <PageHeader title="Comptes" subtitle="Tous ceux qui se sont connectés à l’app." back={{ to: '/admin', label: 'Administration' }} />
  if (accounts.isError) {
    return (
      <Page>
        {header}
        <Notice tone="error">{friendlyError(accounts.error)}</Notice>
      </Page>
    )
  }

  const shown = filterAccounts(accounts.data, filters, now)
  const filtered = (Object.keys(NO_FILTERS) as (keyof AccountFilters)[]).some((k) => k !== 'sort' && filters[k] !== NO_FILTERS[k])
  const chosen = shown.filter((a) => selected.has(a.id))

  async function bulk(label: string, targets: Account[], action: (a: Account) => Promise<void>) {
    setBusy(true)
    setMessage(null)
    const results = await Promise.allSettled(targets.map(action))
    await refresh()
    setBusy(false)
    setSelected(new Set())
    const failed = results.filter((r) => r.status === 'rejected')
    const okCount = results.length - failed.length
    setMessage(
      failed.length === 0
        ? { tone: 'success', text: `${label} : ${okCount} compte(s).` }
        : { tone: 'error', text: `${label} : ${okCount} compte(s) fait(s), ${failed.length} en échec. ${friendlyError((failed[0] as PromiseRejectedResult).reason)}` },
    )
  }

  return (
    <Page>
      {header}
      <Link to="/admin/invitations" className={buttonClass('primary', true)}>
        <Link2 size={20} aria-hidden="true" />
        Inviter quelqu’un
      </Link>

      <div className={styles.search}>
        <Search size={18} aria-hidden="true" />
        <Input type="search" aria-label="Chercher un nom ou un e-mail" placeholder="Nom ou e-mail…" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
      </div>
      <div className={styles.filters}>
        <FilterSelect label="Rôle" value={filters.role} onChange={(v) => set({ role: v as AccountFilters['role'] })} options={[['', 'Tous'], ...[...ROLES].reverse().map((r): [string, string] => [r, ROLE_LABELS[r]])]} />
        <FilterSelect label="Carte" value={filters.card} onChange={(v) => set({ card: v as AccountFilters['card'] })} options={[['', 'Toutes'], ['a-valider', 'À valider'], ['valide', 'Valides']]} />
        <FilterSelect
          label="État"
          value={filters.state}
          onChange={(v) => set({ state: v as AccountFilters['state'] })}
          options={[['', 'Tous'], ['actifs', 'Actifs'], ['suspendus', 'Suspendus'], ['jamais', 'Jamais connectés'], ['inactifs', 'Absents depuis 3 mois']]}
        />
        <FilterSelect
          label="Accès et fiche"
          value={filters.access}
          onChange={(v) => set({ access: v as AccountFilters['access'] })}
          options={[['', 'Tous'], ['buvette', 'Accès buvette'], ['sans-fiche', 'Sans fiche effectif'], ['avec-fiche', 'Avec fiche effectif']]}
        />
        <FilterSelect label="Trier par" value={filters.sort} onChange={(v) => set({ sort: v as AccountFilters['sort'] })} options={[['nom', 'Nom'], ['connexion', 'Dernière connexion'], ['recent', 'Plus récents'], ['role', 'Rôle']]} />
      </div>

      <div className={styles.count}>
        <label className={styles.selectAll}>
          <input
            type="checkbox"
            checked={shown.length > 0 && chosen.length === shown.length}
            ref={(el) => {
              if (el) el.indeterminate = chosen.length > 0 && chosen.length < shown.length
            }}
            onChange={(e) => setSelected(new Set(e.target.checked ? shown.map((a) => a.id) : []))}
          />
          <span role="status">
            <strong>{shown.length}</strong> compte(s)
          </span>
        </label>
        {filtered && (
          <button type="button" className={uiStyles.linkButton} onClick={() => setParams({}, { replace: true })}>
            Effacer les filtres
          </button>
        )}
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {chosen.length > 0 && (
        <section className={styles.bulk} aria-label="Actions sur la sélection">
          <p>
            <strong>{chosen.length}</strong> sélectionné(s)
          </p>
          <div className={styles.actions}>
            <Button small loading={busy} onClick={() => void bulk('Cartes validées', chosen, (a) => setCardValid({ profileId: a.id }, true))}>
              <BadgeCheck size={18} aria-hidden="true" />
              Valider les cartes
            </Button>
            <Button
              small
              variant="secondary"
              disabled={busy}
              onClick={() =>
                void bulk(
                  'Accès buvette donné',
                  chosen.filter((a) => !canUseBuvette(a) && canAdminAccount({ id: user?.id ?? '', role }, a)),
                  (a) => setBuvetteAccess(a.id, true),
                )
              }
            >
              <Coffee size={18} aria-hidden="true" />
              Ouvrir la buvette
            </Button>
            <Button small variant="secondary" disabled={busy} onClick={() => downloadCsv('comptes.csv', accountRows(chosen, now))}>
              <FileSpreadsheet size={18} aria-hidden="true" />
              Exporter
            </Button>
          </div>
        </section>
      )}

      {shown.length === 0 ? (
        <Notice>Aucun compte ne correspond à ces filtres.</Notice>
      ) : (
        <ul className={styles.list}>
          {shown.map((a) => (
            <li key={a.id} className={a.disabled_at ? `${styles.item} ${styles.suspended}` : styles.item}>
              <label className={styles.pick}>
                <input
                  type="checkbox"
                  aria-label={`Sélectionner ${displayName(a)}`}
                  checked={selected.has(a.id)}
                  onChange={(e) =>
                    setSelected((s) => {
                      const next = new Set(s)
                      if (e.target.checked) next.add(a.id)
                      else next.delete(a.id)
                      return next
                    })
                  }
                />
              </label>
              <Link to={`/admin/comptes/${a.id}`} className={styles.itemLink}>
                <PersonAvatar photo={photos.data?.get(a.id)} person={a} size={42} />
                <span className={styles.itemText}>
                  <span className={styles.itemName}>
                    {displayName(a)} {a.id === user?.id && '(toi)'}
                  </span>
                  <span className={styles.itemMeta}>
                    <Badge tone={a.role === 'supporter' ? undefined : 'sky'}>{ROLE_LABELS[a.role]}</Badge>
                    {a.disabled_at && <Badge tone="red">Suspendu</Badge>}
                    {a.buvette_access && <Badge>Buvette</Badge>}
                    {!isCardValid(a, now) && <span className={styles.missing}>Carte à valider</span>}
                  </span>
                  <span className={styles.itemMeta}>{a.last_sign_in_at ? `Vu le ${formatShortDay(new Date(a.last_sign_in_at))}` : 'Jamais connecté'}</span>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}
