import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, ExternalLink, RefreshCw, Trophy } from 'lucide-react'
import { Badge, Button, Card, Field, Notice, Page, PageHeader, Spinner, TextArea } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay, formatTime } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import type { Json } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { RequireStaff } from '../auth/guards'
import { useAllMatches, useTeams, type Team } from '../admin/api'
import { FffUnavailableError, fetchFffClubNo, fetchFffMatches, fetchFffStanding, fetchFffTeams, syncWindow } from './api'
import {
  activeCompetitions,
  championshipOf,
  toStanding,
  fffMatchesUrl,
  fffTeamKey,
  fffTeamsUrl,
  incomingToRow,
  isFffMatch,
  isFffTeam,
  mainChampionship,
  parsePastedJson,
  planSync,
  suggestTeamName,
  teamCategory,
  teamFormat,
  toIncoming,
  type FffMatch,
  type FffTeam,
  type SyncPlan,
} from './fff'
import styles from '../admin/admin.module.css'

export function Component() {
  return (
    <RequireStaff>
      <FffSync />
    </RequireStaff>
  )
}

type Choice = `team:${number}` | 'new' | 'skip'

function defaultChoice(fff: FffTeam, suggested: string, teams: Team[]): Choice {
  const key = fffTeamKey(fff)
  const linked = teams.find((t) => t.fff_key === key)
  if (linked) return `team:${linked.id}`
  const sameName = teams.find((t) => !t.fff_key && t.name.toLocaleLowerCase('fr') === suggested.toLocaleLowerCase('fr'))
  if (sameName) return `team:${sameName.id}`
  const forfeit = fff.engagements?.some((e) => e.competition.type === 'CH' && e.en_forf_gene === 'O')
  return forfeit ? 'skip' : 'new'
}

function FffSync() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const teams = useTeams()
  const existing = useAllMatches()
  const clubNo = useQuery({ queryKey: ['fff', 'clubNo'], queryFn: fetchFffClubNo })

  const [fffTeams, setFffTeams] = useState<FffTeam[] | null>(null)
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [manualTeams, setManualTeams] = useState(false)
  const [manualMatches, setManualMatches] = useState(false)
  const [pasteTeams, setPasteTeams] = useState('')
  const [pasteMatches, setPasteMatches] = useState('')
  const [fffMatches, setFffMatches] = useState<FffMatch[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null)

  const teamList = useMemo(() => teams.data ?? [], [teams.data])
  const club = clubNo.data ?? null
  const period = useMemo(() => syncWindow(), [])

  const suggestions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of fffTeams ?? []) counts.set(t.category_code, (counts.get(t.category_code) ?? 0) + 1)
    return new Map((fffTeams ?? []).map((t) => [fffTeamKey(t), suggestTeamName(t, counts.get(t.category_code) ?? 1)]))
  }, [fffTeams])

  function receiveTeams(list: FffTeam[]) {
    const sorted = [...list].sort((a, b) => a.category_code.localeCompare(b.category_code) || a.code - b.code)
    setFffTeams(sorted)
    const counts = new Map<string, number>()
    for (const t of sorted) counts.set(t.category_code, (counts.get(t.category_code) ?? 0) + 1)
    setChoices(Object.fromEntries(sorted.map((t) => [fffTeamKey(t), defaultChoice(t, suggestTeamName(t, counts.get(t.category_code) ?? 1), teamList)])))
    setMessage(null)
  }

  async function loadTeams() {
    if (!club) return
    setBusy('teams')
    setMessage(null)
    try {
      receiveTeams(await fetchFffTeams(club))
    } catch (err) {
      if (err instanceof FffUnavailableError) setManualTeams(true)
      else setMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  function readPastedTeams() {
    try {
      const list = parsePastedJson(pasteTeams).filter(isFffTeam)
      if (list.length === 0) throw new Error('vide')
      receiveTeams(list)
    } catch {
      setMessage({ tone: 'error', text: 'Le texte collé n’est pas la liste des équipes. Recommence en copiant toute la page (Ctrl+A puis Ctrl+C).' })
    }
  }

  async function saveTeams() {
    if (!supabase || !fffTeams) return
    setBusy('saveTeams')
    setMessage(null)
    try {
      const keys = fffTeams.map(fffTeamKey)
      // 1. Libère les liens qui changent (l'unicité de fff_key l'exige)
      const keep = new Map<number, string>()
      for (const key of keys) {
        const c = choices[key]
        if (c?.startsWith('team:')) keep.set(Number(c.slice(5)), key)
      }
      for (const t of teamList) {
        if (t.fff_key && keep.get(t.id) !== t.fff_key) {
          const { error } = await supabase.from('teams').update({ fff_key: null }).eq('id', t.id)
          if (error) throw error
        }
      }
      // 2. Relie ou crée
      let order = Math.max(0, ...teamList.map((t) => t.sort_order))
      for (const fff of fffTeams) {
        const key = fffTeamKey(fff)
        const c = choices[key]
        if (c?.startsWith('team:')) {
          const { error } = await supabase.from('teams').update({ fff_key: key }).eq('id', Number(c.slice(5)))
          if (error) throw error
        } else if (c === 'new') {
          const { error } = await supabase.from('teams').insert({
            name: suggestions.get(key) ?? key,
            category: teamCategory(fff.category_code),
            format: teamFormat(fff.category_code),
            default_competition: mainChampionship(fff),
            sort_order: ++order,
            fff_key: key,
          })
          if (error) throw error
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['teams'] })
      setMessage({ tone: 'success', text: 'Équipes enregistrées. Tu peux maintenant chercher les matchs.' })
    } catch (err) {
      setMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  const linkedKeys = new Set(teamList.map((t) => t.fff_key).filter(Boolean) as string[])
  const competitions = fffTeams ? activeCompetitions(fffTeams.filter((t) => linkedKeys.has(fffTeamKey(t)))) : []

  async function loadMatches() {
    setBusy('matches')
    setMessage(null)
    try {
      setFffMatches(
        await fetchFffMatches(
          competitions.map((c) => c.cp_no),
          period,
          (done, total) => setBusy(`matches:${done}/${total}`),
        ),
      )
    } catch (err) {
      if (err instanceof FffUnavailableError) setManualMatches(true)
      else setMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  function readPastedMatches() {
    try {
      const list = parsePastedJson(pasteMatches).filter(isFffMatch)
      if (list.length === 0) throw new Error('vide')
      setFffMatches(list)
      setMessage(null)
    } catch {
      setMessage({ tone: 'error', text: 'Le texte collé ne contient pas de matchs. Copie toute la page de la FFF (Ctrl+A puis Ctrl+C).' })
    }
  }

  async function updateStandings() {
    if (!supabase || !fffTeams || !club) return
    setBusy('standings')
    setMessage(null)
    try {
      const targets = fffTeams
        .map((fff) => ({ fff, team: teamList.find((t) => t.fff_key === fffTeamKey(fff)), champ: championshipOf(fff) }))
        .filter((x) => x.team && x.champ)
      let done = 0
      for (const { fff, team, champ } of targets) {
        const lines = await fetchFffStanding(champ!.cp_no, champ!.phase, champ!.poule)
        if (lines.length === 0) continue
        const s = toStanding(lines, club, fffTeamKey(fff))
        const { error } = await supabase.from('standings').upsert({
          team_id: team!.id,
          competition: champ!.name,
          poule: s.poule,
          matchday: s.matchday,
          standings_date: s.date,
          rows: s.rows as unknown as Json,
          synced_at: new Date().toISOString(),
        })
        if (error) throw error
        done++
      }
      await queryClient.invalidateQueries({ queryKey: ['standings'] })
      setMessage({ tone: 'success', text: `${done} classement(s) mis à jour.` })
    } catch (err) {
      setMessage({
        tone: 'error',
        text: err instanceof FffUnavailableError ? 'La FFF n’a pas répondu. Réessaie dans un moment.' : friendlyError(err),
      })
    } finally {
      setBusy(null)
    }
  }

  const plan: SyncPlan | null = useMemo(() => {
    if (!fffMatches || !club) return null
    const teamIdByKey = new Map(teamList.filter((t) => t.fff_key).map((t) => [t.fff_key as string, t.id]))
    const incoming = fffMatches.map((m) => toIncoming(m, club, teamIdByKey)).filter((m) => m !== null)
    return planSync(incoming, existing.data ?? [])
  }, [fffMatches, club, teamList, existing.data])

  async function applyPlan() {
    if (!supabase || !plan) return
    setBusy('apply')
    try {
      const now = new Date().toISOString()
      if (plan.creates.length) {
        const { error } = await supabase.from('matches').insert(plan.creates.map((m) => incomingToRow(m, now)))
        if (error) throw error
      }
      for (const u of plan.updates) {
        const row = { ...incomingToRow(u.incoming, now), ...(u.meeting_at !== undefined ? { meeting_at: u.meeting_at } : {}) }
        const { error } = await supabase.from('matches').update(row).eq('id', u.id)
        if (error) throw error
      }
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      navigate('/admin/matchs', {
        state: { flash: `Synchronisation terminée : ${plan.creates.length} ajouté(s), ${plan.updates.length} mis à jour.` },
      })
    } catch (err) {
      setMessage({ tone: 'error', text: friendlyError(err) })
      setBusy(null)
    }
  }

  if (teams.isPending || existing.isPending || clubNo.isPending) return <Spinner />
  const teamName = (id: number | null) => teamList.find((t) => t.id === id)?.name ?? '?'

  return (
    <Page>
      <PageHeader
        title="Synchroniser avec la FFF"
        subtitle="Récupère automatiquement les dates, horaires, stades et scores officiels des équipes du club."
        back={{ to: '/admin/matchs', label: 'Matchs' }}
      />
      {!club && <Notice tone="error">Le numéro FFF du club n’est pas renseigné dans les réglages.</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <Card title="1. Équipes engagées à la FFF">
        {!fffTeams && !manualTeams && (
          <Button block loading={busy === 'teams'} onClick={() => void loadTeams()} disabled={!club}>
            <Download size={20} aria-hidden="true" />
            Lire les équipes sur la FFF
          </Button>
        )}

        {manualTeams && !fffTeams && club && (
          <ManualPaste
            intro="La FFF n’autorise pas l’app à lire directement ses données. On passe par un copier-coller, c’est rapide :"
            links={[{ label: 'Ouvrir la liste des équipes', url: fffTeamsUrl(club) }]}
            value={pasteTeams}
            onChange={setPasteTeams}
            onRead={readPastedTeams}
          />
        )}

        {fffTeams && (
          <>
            <p className={uiStyles.hint}>Pour chaque équipe FFF, choisis l’équipe de l’app correspondante.</p>
            <ul className={styles.list}>
              {fffTeams.map((t) => {
                const key = fffTeamKey(t)
                const suggested = suggestions.get(key) ?? key
                const champ = mainChampionship(t)
                return (
                  <li key={key} className={styles.item} style={{ flexWrap: 'wrap' }}>
                    <span className={styles.itemMain} style={{ flexBasis: '100%' }}>
                      <span className={styles.itemTitle}>{suggested}</span>
                      <span className={styles.itemMeta}>
                        <Badge>{key}</Badge>
                        {champ && <span>{champ}</span>}
                      </span>
                    </span>
                    <select
                      className={uiStyles.input}
                      style={{ width: '100%' }}
                      aria-label={`Équipe de l’app pour ${suggested}`}
                      value={choices[key] ?? 'skip'}
                      onChange={(e) => setChoices((c) => ({ ...c, [key]: e.target.value as Choice }))}
                    >
                      <option value="new">Créer « {suggested} »</option>
                      {teamList.map((team) => (
                        <option key={team.id} value={`team:${team.id}`}>
                          {team.name}
                        </option>
                      ))}
                      <option value="skip">Ne pas suivre</option>
                    </select>
                  </li>
                )
              })}
            </ul>
            <Button block loading={busy === 'saveTeams'} onClick={() => void saveTeams()}>
              Enregistrer les équipes
            </Button>
          </>
        )}
      </Card>

      <Card title="2. Matchs">
        {linkedKeys.size === 0 ? (
          <p className={uiStyles.hint}>Relie d’abord au moins une équipe ci-dessus.</p>
        ) : !fffTeams ? (
          <p className={uiStyles.hint}>Commence par l’étape 1 (lecture des équipes), même si elles sont déjà reliées.</p>
        ) : (
          <>
            <p className={uiStyles.hint}>
              Période : du {formatShortDay(new Date(period.after))} au {formatShortDay(new Date(period.before))} ·{' '}
              {competitions.length} compétition(s) en cours.
            </p>
            {!fffMatches && !manualMatches && (
              <Button block loading={busy?.startsWith('matches') ?? false} onClick={() => void loadMatches()}>
                <RefreshCw size={20} aria-hidden="true" />
                {busy?.startsWith('matches:') ? `Lecture… ${busy.slice(8)}` : 'Chercher les matchs'}
              </Button>
            )}
            {manualMatches && !fffMatches && (
              <ManualPaste
                intro="Ouvre chaque lien, copie toute la page et colle-la à la suite dans la case (un lien après l’autre) :"
                links={competitions.map((c) => ({ label: c.name, url: fffMatchesUrl(c.cp_no, period.after, period.before) }))}
                value={pasteMatches}
                onChange={setPasteMatches}
                onRead={readPastedMatches}
              />
            )}
          </>
        )}
      </Card>

      <Card title="Classements">
        {linkedKeys.size === 0 || !fffTeams ? (
          <p className={uiStyles.hint}>Disponible après l’étape 1, pour chaque équipe reliée.</p>
        ) : (
          <>
            <p className={uiStyles.hint}>Récupère le classement officiel de la poule de chaque équipe reliée.</p>
            <Button block variant="secondary" loading={busy === 'standings'} onClick={() => void updateStandings()}>
              <Trophy size={20} aria-hidden="true" />
              Mettre à jour les classements
            </Button>
          </>
        )}
      </Card>

      {plan && (
        <Card title="3. Vérifie et enregistre">
          <div className={uiStyles.row}>
            <Badge tone="sky">{plan.creates.length} nouveau(x)</Badge>
            <Badge tone="sky">{plan.updates.length} à mettre à jour</Badge>
            <Badge>{plan.unchanged} déjà à jour</Badge>
            {plan.unmapped.length > 0 && <Badge>{plan.unmapped.length} d’équipes non suivies</Badge>}
          </div>
          {plan.creates.length + plan.updates.length === 0 ? (
            <Notice tone="success">Le calendrier de l’app est déjà à jour.</Notice>
          ) : (
            <ul className={styles.preview}>
              {plan.creates.map((m) => (
                <li key={m.fff_ma_no} className={`${styles.previewItem} ${styles.previewOk}`}>
                  <span className={styles.previewLine}>Nouveau · {teamName(m.team_id)}</span>
                  <span>
                    <strong>{m.is_home ? 'Reçoit' : 'Chez'} {m.opponent}</strong> — {formatShortDay(new Date(m.kickoff_at))} à{' '}
                    {formatTime(new Date(m.kickoff_at))}
                    <br />
                    <span className={uiStyles.hint}>{m.competition}</span>
                  </span>
                </li>
              ))}
              {plan.updates.map((u) => (
                <li key={u.incoming.fff_ma_no} className={`${styles.previewItem} ${styles.previewSkip}`}>
                  <span className={styles.previewLine}>
                    {u.linked ? 'Relié au match saisi à la main' : 'Mis à jour'} · {teamName(u.incoming.team_id)}
                    {u.changes.length > 0 && ` · ${u.changes.join(', ')}`}
                  </span>
                  <span>
                    <strong>{u.incoming.is_home ? 'Reçoit' : 'Chez'} {u.incoming.opponent}</strong> —{' '}
                    {formatShortDay(new Date(u.incoming.kickoff_at))} à {formatTime(new Date(u.incoming.kickoff_at))}
                    {u.incoming.status === 'joue' && ` · ${u.incoming.score_for} – ${u.incoming.score_against}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Button
            block
            loading={busy === 'apply'}
            disabled={plan.creates.length + plan.updates.length === 0}
            onClick={() => void applyPlan()}
          >
            Enregistrer {plan.creates.length + plan.updates.length} changement(s)
          </Button>
        </Card>
      )}
    </Page>
  )
}

function ManualPaste({
  intro,
  links,
  value,
  onChange,
  onRead,
}: {
  intro: string
  links: { label: string; url: string }[]
  value: string
  onChange: (v: string) => void
  onRead: () => void
}) {
  return (
    <div className={styles.form}>
      <Notice>{intro}</Notice>
      <ol style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: 'var(--space-2)' }}>
        <li>
          Ouvre {links.length > 1 ? 'les liens' : 'le lien'} :
          <div className={styles.actions} style={{ marginTop: 'var(--space-2)' }}>
            {links.map((l) => (
              <a key={l.url} className={`${uiStyles.button} ${uiStyles.secondary} ${uiStyles.small}`} href={l.url} target="_blank" rel="noreferrer">
                <ExternalLink size={16} aria-hidden="true" />
                {l.label}
              </a>
            ))}
          </div>
        </li>
        <li>Dans la page qui s’ouvre : Ctrl+A puis Ctrl+C (sur téléphone : « Tout sélectionner » puis « Copier »).</li>
        <li>Reviens ici et colle dans la case :</li>
      </ol>
      <Field label="Contenu copié depuis la FFF">
        {(a) => <TextArea {...a} rows={5} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} placeholder="[{…}]" />}
      </Field>
      <Button block disabled={!value.trim()} onClick={onRead}>
        Lire le contenu collé
      </Button>
    </div>
  )
}

