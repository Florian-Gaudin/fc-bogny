import type { ReactNode } from 'react'
import { Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { useAuth } from '../auth/authContext'
import { RequireAuth } from '../auth/guards'

/** Dirigeants et coachs ; la base limite ensuite chacun à ses équipes. */
export function RequireTeamManager({ children }: { children: ReactNode }) {
  const { loading, isStaff, role } = useAuth()
  return (
    <RequireAuth>
      {loading ? (
        <Spinner />
      ) : isStaff || role === 'coach' ? (
        children
      ) : (
        <Page>
          <PageHeader title="Effectifs" />
          <Notice>Les effectifs sont réservés aux dirigeants et aux coachs.</Notice>
        </Page>
      )}
    </RequireAuth>
  )
}
