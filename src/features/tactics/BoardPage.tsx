import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { friendlyError } from '../../lib/errors'
import { Board } from './Board'
import {
  createClubLineup,
  deleteClubLineup,
  fetchClubLineup,
  addRosterPlayer,
  fetchRoster,
  saveClubLineup,
  setClubFavorite,
  useManagedTeams,
} from './clubApi'
import { pruneLineup } from './logic'
import { putLineup, putSquad, removeLineup, setLocalFavorite, useLineups, useSquads } from './store'

const BACK = { to: '/compo', label: 'Compos' }

function Missing({ text }: { text: string }) {
  return (
    <Page>
      <PageHeader title="Compo introuvable" back={BACK} />
      <Notice>{text}</Notice>
    </Page>
  )
}

/** Compo enregistrée sur ce téléphone. */
export function BoardPage() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const lineups = useLineups()
  const squads = useSquads()
  if (lineups.isPending || squads.isPending) return <Spinner />
  const lineup = lineups.data?.find((l) => l.id === id)
  const squad = squads.data?.find((s) => s.id === lineup?.squadId)
  if (!lineup || !squad) return <Missing text="Cette compo n’existe pas sur ce téléphone (elle est enregistrée sur l’appareil qui l’a créée)." />
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tactics'] })
  return (
    <Board
      key={lineup.id}
      initial={pruneLineup(lineup, squad)}
      squad={squad}
      shared={false}
      backTo={BACK}
      squadLink={`/compo/effectif/${squad.id}`}
      persist={(l) => putLineup(l).then(refresh)}
      persistSquad={(s) => putSquad(s).then(refresh)}
      persistFavorite={(f) => setLocalFavorite(lineup.id, f).then(refresh)}
      duplicate={(copy) => putLineup(copy).then(refresh).then(() => `/compo/${copy.id}`)}
      remove={() => removeLineup(lineup.id).then(refresh)}
    />
  )
}

/** Compo du club : partagée entre les coachs de l'équipe et les dirigeants. */
export function ClubBoardPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const teams = useManagedTeams()
  const data = useQuery({
    queryKey: ['tactics', 'club', 'board', id, teams.data?.length],
    enabled: teams.isSuccess,
    queryFn: async () => {
      const lineup = await fetchClubLineup(id)
      const team = lineup ? teams.data?.find((t) => String(t.id) === lineup.squadId) : undefined
      if (!lineup || !team) return null
      return { lineup, squad: await fetchRoster(team) }
    },
    // Le tableau garde son propre état pendant l'édition
    staleTime: Infinity,
    gcTime: 0,
  })

  if (teams.isPending || data.isPending) return <Spinner />
  if (teams.isError || data.isError) {
    return (
      <Page>
        <PageHeader title="Compo" back={BACK} />
        <Notice tone="error">{friendlyError(teams.error ?? data.error)}</Notice>
      </Page>
    )
  }
  if (!data.data) return <Missing text="Cette compo n’existe plus, ou elle concerne une équipe qui ne t’est pas confiée." />

  const { lineup, squad } = data.data
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tactics', 'club', 'lineups'] })
  return (
    <Board
      key={lineup.id}
      initial={pruneLineup(lineup, squad)}
      squad={squad}
      shared
      backTo={BACK}
      squadLink={`/effectifs?equipe=${squad.id}`}
      persist={(l) => saveClubLineup(l).then(refresh)}
      persistSquad={(_, added) =>
        addRosterPlayer(Number(squad.id), added).then(() => queryClient.invalidateQueries({ queryKey: ['members'] }))
      }
      persistFavorite={(f) => setClubFavorite(lineup.id, f).then(refresh)}
      duplicate={(copy) =>
        createClubLineup(copy)
          .then(async (newId) => {
            await refresh()
            return `/compo/club/${newId}`
          })
      }
      remove={() => deleteClubLineup(lineup.id).then(refresh)}
    />
  )
}
