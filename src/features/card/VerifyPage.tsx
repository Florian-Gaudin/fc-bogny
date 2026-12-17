import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleX } from 'lucide-react'
import { Button, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { seasonFor } from '../../lib/season'
import { useNow } from '../../lib/useNow'
import { RequireStaff } from '../auth/guards'
import { ROLE_LABELS, displayName } from '../auth/roles'
import { setCardValid, useVerifiedCard } from './api'
import styles from './CardPage.module.css'
import { formatMemberNumber } from './logic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Ouverte en scannant le QR code d'une carte. */
export function Component() {
  return (
    <RequireStaff>
      <Verify />
    </RequireStaff>
  )
}

function Verify() {
  const { token = '' } = useParams()
  const readable = UUID.test(token)
  const season = seasonFor(useNow(60_000))
  const queryClient = useQueryClient()
  const { data, isPending, isError, error } = useVerifiedCard(token, readable)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Vérification de carte'
  }, [])

  const header = <PageHeader title="Vérification" back={{ to: '/admin/membres', label: 'Membres' }} />
  if (readable && isPending) return <Spinner />
  if (isError) {
    return (
      <Page>
        {header}
        <Notice tone="error">{friendlyError(error)}</Notice>
      </Page>
    )
  }
  if (!data) {
    return (
      <Page>
        {header}
        <section className={`${styles.result} ${styles.invalid}`} role="status">
          <p className={styles.resultTitle}>
            <CircleX size={32} aria-hidden="true" /> Carte inconnue
          </p>
          <p>Ce QR code ne correspond à aucun membre du club.</p>
        </section>
      </Page>
    )
  }

  async function validate() {
    setBusy(true)
    setFailure(null)
    try {
      await setCardValid({ token }, true)
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
    } catch (err) {
      setFailure(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      {header}
      <section className={`${styles.result} ${data.is_valid ? styles.valid : styles.invalid}`} role="status">
        <p className={styles.resultTitle}>
          {data.is_valid ? <CircleCheck size={32} aria-hidden="true" /> : <CircleX size={32} aria-hidden="true" />}
          {data.is_valid ? 'Membre valide' : 'Non valide'}
        </p>
        {data.photo && <img src={data.photo} alt="" className={styles.resultPhoto} />}
        <p className={styles.resultName}>{displayName(data)}</p>
        <p>
          {ROLE_LABELS[data.role]} · carte n° {formatMemberNumber(data.member_number)} · {season}
        </p>
      </section>
      {!data.is_valid && (
        <>
          <p className={uiStyles.hint}>
            {data.valid_season ? `Dernière inscription : ${data.valid_season}.` : 'Son inscription n’a pas encore été confirmée.'} Tu peux la
            confirmer ici.
          </p>
          <Button block loading={busy} onClick={() => void validate()}>
            Confirmer l’inscription {season}
          </Button>
        </>
      )}
      {failure && <Notice tone="error">{failure}</Notice>}
      {!data.photo && <p className={uiStyles.hint}>Pas de photo sur cette carte : demande une pièce d’identité en cas de doute.</p>}
    </Page>
  )
}
