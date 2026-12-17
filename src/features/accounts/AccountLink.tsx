import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Card, Notice, Select } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { displayName } from '../auth/roles'
import { linkAccount } from '../members/api'
import type { Member } from '../members/logic'
import { useAccounts, useRefreshAccounts } from './api'
import { suggestMember } from './logic'

/** Sur une fiche (dirigeants) : le compte de la personne, ou de quoi le relier. */
export function AccountLink({ member }: { member: Member }) {
  const accounts = useAccounts()
  const refresh = useRefreshAccounts()
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const linked = accounts.data?.find((a) => a.id === member.profileId)
  const free = (accounts.data ?? []).filter((a) => !a.member_id)
  const suggestion = free.find((a) => suggestMember(a, [member]))
  const target = choice || suggestion?.id || ''

  async function link() {
    setBusy(true)
    setError(null)
    try {
      await linkAccount(member.id, target)
      await refresh()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Compte dans l’app">
      {linked ? (
        <Link to={`/admin/comptes/${linked.id}`} className={buttonClass('secondary', true)}>
          Voir le compte de {displayName(linked)}
        </Link>
      ) : free.length === 0 ? (
        <p className={uiStyles.hint}>
          Pas de compte relié. Invite la personne depuis <Link to="/admin/invitations">les invitations</Link>.
        </p>
      ) : (
        <>
          <p className={uiStyles.hint}>{suggestion ? `Le compte de ${displayName(suggestion)} semble correspondre.` : 'Pas de compte relié à cette fiche.'}</p>
          <Select aria-label="Compte à relier" value={target} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Choisir un compte…</option>
            {free.map((a) => (
              <option key={a.id} value={a.id}>
                {displayName(a)} ({a.email})
              </option>
            ))}
          </Select>
          <Button variant="secondary" block disabled={!target} loading={busy} onClick={() => void link()}>
            Relier ce compte
          </Button>
        </>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </Card>
  )
}
