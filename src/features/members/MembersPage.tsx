import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Copy, FileSpreadsheet, Phone, Search, Upload, UserPlus } from 'lucide-react'
import { Badge, Button, Input, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { downloadCsv } from '../../lib/csv'
import { friendlyError } from '../../lib/errors'
import { copyText } from '../../lib/share'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { PersonAvatar } from '../auth/Avatar'
import { useClubIdentity } from '../club/api'
import { useManagedTeams } from '../tactics/clubApi'
import { useMembers } from './api'
import { FilterSelect } from './FilterSelect'
import { RequireTeamManager } from './guard'
import {
  GAP_LABELS,
  KIND_LABELS,
  NO_FILTERS,
  categoriesOf,
  category,
  contactEmails,
  filterMembers,
  gaps,
  internationalPhone,
  memberName,
  memberRows,
  type Member,
  type MemberFilters,
} from './logic'
import styles from './Members.module.css'

export function Component() {
  return (
    <RequireTeamManager>
      <Members />
    </RequireTeamManager>
  )
}

/** Les filtres vivent dans l'adresse : on les retrouve en revenant d'une fiche. */
const PARAMS: Record<keyof MemberFilters, string> = { search: 'q', team: 'equipe', kind: 'type', category: 'categorie', state: 'etat', sort: 'tri' }

function readFilters(params: URLSearchParams): MemberFilters {
  const f = { ...NO_FILTERS } as Record<keyof MemberFilters, string>
  for (const key of Object.keys(PARAMS) as (keyof MemberFilters)[]) f[key] = params.get(PARAMS[key]) ?? NO_FILTERS[key]
  return f as MemberFilters
}

function Members() {
  const club = useClubIdentity()
  const { isStaff } = useAuth()
  const now = useNow(60 * 60_000)
  const [params, setParams] = useSearchParams()
  const members = useMembers()
  const teams = useManagedTeams()
  const [message, setMessage] = useState<string | null>(null)
  const filters = readFilters(params)

  useEffect(() => {
    document.title = `Effectifs · ${club.shortName}`
  }, [club.shortName])

  const set = (patch: Partial<MemberFilters>) => {
    const next = { ...filters, ...patch }
    const query = new URLSearchParams()
    for (const key of Object.keys(PARAMS) as (keyof MemberFilters)[]) if (next[key] !== NO_FILTERS[key]) query.set(PARAMS[key], next[key])
    setParams(query, { replace: true })
    setMessage(null)
  }

  if (members.isPending || teams.isPending) return <Spinner />
  if (members.isError || teams.isError) {
    return (
      <Page>
        <PageHeader title="Effectifs" />
        <Notice tone="error">{friendlyError(members.error ?? teams.error)}</Notice>
      </Page>
    )
  }

  const all = members.data
  const shown = filterMembers(all, filters, now)
  const filtered = (Object.keys(NO_FILTERS) as (keyof MemberFilters)[]).some((k) => k !== 'sort' && filters[k] !== NO_FILTERS[k])
  const newLink = `/effectifs/nouveau${/^[0-9]+$/.test(filters.team) ? `?equipe=${filters.team}` : ''}`
  const emails = contactEmails(shown, now)

  async function copyEmails() {
    const ok = await copyText(emails.join('; '))
    setMessage(ok ? `${emails.length} adresse(s) copiée(s) : colle-les en copie cachée (Cci) de ton e-mail.` : 'Copie impossible sur cet appareil.')
  }

  return (
    <Page>
      <PageHeader title="Effectifs" subtitle={isStaff ? 'Joueurs, éducateurs, dirigeants et leurs contacts.' : 'Les joueurs de tes équipes et leurs contacts.'} />

      <div className={styles.actions}>
        <Link to={newLink} className={buttonClass('primary')}>
          <UserPlus size={20} aria-hidden="true" />
          Ajouter
        </Link>
        <Link to="/effectifs/import" className={buttonClass('secondary')}>
          <Upload size={20} aria-hidden="true" />
          Importer
        </Link>
      </div>

      {all.length === 0 ? (
        <Notice>Aucune fiche pour l’instant. Le plus rapide : « Importer » une liste copiée depuis Excel ou Footclubs.</Notice>
      ) : (
        <>
          <div className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <Input type="search" aria-label="Chercher un nom, un parent, un téléphone" placeholder="Nom, parent, téléphone…" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
          </div>
          <div className={styles.filters}>
            <FilterSelect
              label="Équipe"
              value={filters.team}
              onChange={(team) => set({ team })}
              options={[['', 'Toutes'], ...(isStaff ? ([['aucune', 'Sans équipe']] as [string, string][]) : []), ...teams.data.map((t): [string, string] => [String(t.id), t.name])]}
            />
            <FilterSelect label="Catégorie" value={filters.category} onChange={(c) => set({ category: c })} options={[['', 'Toutes'], ...categoriesOf(all, now).map((c): [string, string] => [c, c])]} />
            <FilterSelect label="Type" value={filters.kind} onChange={(kind) => set({ kind: kind as MemberFilters['kind'] })} options={[['', 'Tous'], ...(Object.entries(KIND_LABELS) as [string, string][])]} />
            <FilterSelect
              label="À vérifier"
              value={filters.state}
              onChange={(state) => set({ state: state as MemberFilters['state'] })}
              options={[['', 'Tout'], ...(Object.entries(GAP_LABELS) as [string, string][]), ['refus', 'Accord photo refusé'], ['sans-compte', 'Sans compte'], ['archives', 'Fiches archivées']]}
            />
            <FilterSelect label="Trier par" value={filters.sort} onChange={(sort) => set({ sort: sort as MemberFilters['sort'] })} options={[['nom', 'Nom'], ['numero', 'Numéro'], ['categorie', 'Catégorie'], ['recent', 'Ajout récent']]} />
          </div>

          <div className={styles.count}>
            <span role="status">
              <strong>{shown.length}</strong> {shown.length > 1 ? 'personnes' : 'personne'}
            </span>
            {filtered && (
              <button type="button" className={uiStyles.linkButton} onClick={() => setParams({}, { replace: true })}>
                Effacer les filtres
              </button>
            )}
          </div>

          {shown.length === 0 ? (
            <Notice>Personne ne correspond à ces filtres.</Notice>
          ) : (
            <ul className={styles.list}>
              {shown.map((m) => (
                <MemberItem key={m.id} member={m} now={now} />
              ))}
            </ul>
          )}

          {shown.length > 0 && (
            <div className={styles.actions}>
              <Button variant="secondary" aria-label="Copier les adresses e-mail" disabled={emails.length === 0} onClick={() => void copyEmails()}>
                <Copy size={18} aria-hidden="true" />
                E-mails
              </Button>
              <Button variant="secondary" onClick={() => downloadCsv('effectifs.csv', memberRows(shown, now))}>
                <FileSpreadsheet size={18} aria-hidden="true" />
                Exporter
              </Button>
            </div>
          )}
          {message && <Notice tone="success">{message}</Notice>}
          <p className={uiStyles.hint}>Ces informations sont personnelles : ne les partage pas hors du club. Pour un mineur, « E-mails » copie ceux des parents.</p>
        </>
      )}
    </Page>
  )
}

function MemberItem({ member: m, now }: { member: Member; now: Date }) {
  const missing = gaps(m, now)
  const phone = m.phone ?? m.guardians.find((g) => g.phone)?.phone
  const cat = m.kind === 'joueur' ? category(m.birthYear, now) : null
  return (
    <li className={styles.item}>
      <Link to={`/effectifs/${m.id}`} className={styles.itemLink}>
        <PersonAvatar person={{ first_name: m.firstName, last_name: m.lastName }} size={42} />
        <span className={styles.itemText}>
          <span className={styles.itemName}>
            {memberName(m)}
            {m.shirtNumber !== null && <span className={`${styles.number} num`}>{m.shirtNumber}</span>}
          </span>
          <span className={styles.itemMeta}>
            {m.kind !== 'joueur' && <Badge tone="sky">{KIND_LABELS[m.kind]}</Badge>}
            {[m.teams.map((t) => t.name).join(', '), cat].filter(Boolean).join(' · ')}
            {missing.length > 0 && <span className={styles.missing}>{missing.length === 1 ? GAP_LABELS[missing[0]!] : `${missing.length} infos à compléter`}</span>}
          </span>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
      {phone && (
        <a href={`tel:${internationalPhone(phone)}`} className={styles.call} aria-label={`Appeler ${m.phone ? memberName(m) : `les parents de ${memberName(m)}`}`}>
          <Phone size={18} aria-hidden="true" />
        </a>
      )}
    </li>
  )
}
