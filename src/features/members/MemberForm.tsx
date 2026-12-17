import { useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Segmented, Select } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { saveMember, useRefreshMembers } from './api'
import { KIND_LABELS, POSITION_LABELS, ageStatus, category, type FieldPosition, type Guardian, type Kind, type Member } from './logic'
import styles from './Members.module.css'

interface MemberFormProps {
  member: Member | null
  teams: { id: number; name: string }[]
  defaultTeam?: number
  onDone: (id: string) => void
  onCancel: () => void
}

type Consent = 'attente' | 'oui' | 'non'

const emptyGuardian: Guardian = { name: '', phone: null, email: null }

/** Création ou modification d'une fiche. */
export function MemberForm({ member, teams, defaultTeam, onDone, onCancel }: MemberFormProps) {
  const { isStaff } = useAuth()
  const refresh = useRefreshMembers()
  const now = useNow(60 * 60_000)
  const [firstName, setFirstName] = useState(member?.firstName ?? '')
  const [lastName, setLastName] = useState(member?.lastName ?? '')
  const [kind, setKind] = useState<Kind>(member?.kind ?? 'joueur')
  const [birthYear, setBirthYear] = useState(String(member?.birthYear ?? ''))
  const [number, setNumber] = useState(String(member?.shirtNumber ?? ''))
  const [position, setPosition] = useState<FieldPosition | ''>(member?.fieldPosition ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [consent, setConsent] = useState<Consent>(member?.photoConsent === true ? 'oui' : member?.photoConsent === false ? 'non' : 'attente')
  const [teamIds, setTeamIds] = useState<Set<number>>(new Set(member ? member.teams.map((t) => t.id) : defaultTeam ? [defaultTeam] : teams.length === 1 && !isStaff ? [teams[0]!.id] : []))
  const [guardians, setGuardians] = useState<Guardian[]>(member?.guardians ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const year = /^[0-9]{4}$/.test(birthYear) ? Number(birthYear) : null
  const cat = category(year, now)
  const minor = ageStatus(year, now) === 'mineur'

  const setGuardian = (i: number, patch: Partial<Guardian>) => setGuardians((gs) => gs.map((g, k) => (k === i ? { ...g, ...patch } : g)))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!isStaff && teamIds.size === 0 && !member) {
      setError('Choisis au moins une équipe.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const id = await saveMember(
        member?.id ?? null,
        {
          first_name: firstName,
          last_name: lastName,
          ...(isStaff ? { kind } : {}),
          birth_year: year,
          shirt_number: number === '' ? null : Number(number),
          field_position: position || null,
          phone: phone || null,
          email: email || null,
          photo_consent: consent === 'attente' ? null : consent === 'oui',
        },
        [...teamIds],
        guardians.filter((g) => g.name.trim() || g.phone || g.email).map((g) => ({ ...g, name: g.name.trim() || 'Parent' })),
      )
      await refresh()
      onDone(id)
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className={styles.form}>
      <Card title="Identité">
        <div className={uiStyles.grid2}>
          <Field label="Prénom">{(a) => <Input {...a} value={firstName} maxLength={60} autoComplete="off" onChange={(e) => setFirstName(e.target.value)} />}</Field>
          <Field label="Nom">{(a) => <Input {...a} value={lastName} maxLength={60} required autoComplete="off" onChange={(e) => setLastName(e.target.value)} />}</Field>
        </div>
        {isStaff && (
          <Field label="Type">
            {(a) => (
              <Select {...a} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                {Object.entries(KIND_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <Field label="Année de naissance" hint={cat ? `Catégorie ${cat} cette saison${minor ? ' · mineur' : ''}` : 'L’année suffit : la catégorie se calcule toute seule chaque saison.'}>
          {(a) => <Input {...a} inputMode="numeric" pattern="(19|20)[0-9]{2}" maxLength={4} placeholder="2014" value={birthYear} onChange={(e) => setBirthYear(e.target.value.replace(/[^0-9]/g, ''))} />}
        </Field>
        <fieldset className={styles.chips}>
          <legend className={uiStyles.label}>Équipes</legend>
          {teams.map((t) => (
            <label key={t.id} className={styles.chip}>
              <input
                type="checkbox"
                checked={teamIds.has(t.id)}
                onChange={(e) =>
                  setTeamIds((s) => {
                    const next = new Set(s)
                    if (e.target.checked) next.add(t.id)
                    else next.delete(t.id)
                    return next
                  })
                }
              />
              {t.name}
            </label>
          ))}
        </fieldset>
        {kind === 'joueur' && (
          <div className={uiStyles.grid2}>
            <Field label="Numéro">{(a) => <Input {...a} inputMode="numeric" maxLength={2} value={number} onChange={(e) => setNumber(e.target.value.replace(/[^0-9]/g, ''))} />}</Field>
            <Field label="Poste">
              {(a) => (
                <Select {...a} value={position} onChange={(e) => setPosition(e.target.value as FieldPosition | '')}>
                  <option value="">–</option>
                  {Object.entries(POSITION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        )}
      </Card>

      <Card title="Contact">
        <PhoneEmail phone={phone} email={email} onPhone={setPhone} onEmail={setEmail} />
      </Card>

      <Card title="Parents ou responsables">
        {guardians.length === 0 && <p className={uiStyles.hint}>{minor ? 'Ajoute au moins un parent : c’est lui qu’on contactera.' : 'Utile pour les mineurs.'}</p>}
        {guardians.map((g, i) => (
          <fieldset key={i} className={styles.guardian}>
            <legend className={uiStyles.label}>Parent {i + 1}</legend>
            <button type="button" className={styles.removeGuardian} aria-label={`Retirer le parent ${i + 1}`} onClick={() => setGuardians((gs) => gs.filter((_, k) => k !== i))}>
              <X size={18} aria-hidden="true" />
            </button>
            <Field label="Nom">{(a) => <Input {...a} value={g.name} maxLength={80} autoComplete="off" onChange={(e) => setGuardian(i, { name: e.target.value })} />}</Field>
            <PhoneEmail phone={g.phone ?? ''} email={g.email ?? ''} onPhone={(v) => setGuardian(i, { phone: v })} onEmail={(v) => setGuardian(i, { email: v })} />
          </fieldset>
        ))}
        {guardians.length < 4 && (
          <Button variant="secondary" block onClick={() => setGuardians((gs) => [...gs, emptyGuardian])}>
            <Plus size={20} aria-hidden="true" />
            Ajouter un parent
          </Button>
        )}
      </Card>

      <Card title="Droit à l’image">
        <Segmented<Consent>
          label="Photos publiées par le club"
          value={consent}
          onChange={setConsent}
          options={[
            { value: 'attente', label: 'À demander' },
            { value: 'oui', label: 'Accord' },
            { value: 'non', label: 'Refus' },
          ]}
        />
        <p className={uiStyles.hint}>{minor ? 'Pour un mineur, c’est l’accord des parents qui compte.' : 'Note la réponse de la personne.'}</p>
      </Card>

      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" block loading={busy}>
        Enregistrer
      </Button>
      <Button variant="ghost" block disabled={busy} onClick={onCancel}>
        Annuler
      </Button>
    </form>
  )
}

function PhoneEmail({ phone, email, onPhone, onEmail }: { phone: string; email: string; onPhone: (v: string) => void; onEmail: (v: string) => void }) {
  return (
    <>
      <Field label="Téléphone">
        {(a) => <Input {...a} type="tel" inputMode="tel" autoComplete="off" pattern="[+]?[0-9 .()\/\-]{6,24}" title="Un numéro de téléphone, par exemple 06 12 34 56 78" value={phone} onChange={(e) => onPhone(e.target.value)} />}
      </Field>
      <Field label="E-mail">{(a) => <Input {...a} type="email" inputMode="email" autoComplete="off" autoCapitalize="none" maxLength={120} value={email} onChange={(e) => onEmail(e.target.value)} />}</Field>
    </>
  )
}
