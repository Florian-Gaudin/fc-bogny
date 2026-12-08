import { useState } from 'react'
import { Copy, Smartphone } from 'lucide-react'
import { Button, Card, Field, Notice, Page, PageHeader, Select } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { env } from '../../config/env'
import { copyText } from '../../lib/share'
import { useTeams } from '../admin/api'
import { useClubIdentity } from '../club/api'
import { calendarFeedUrl, googleSubscribeUrl, outlookSubscribeUrl, webcalUrl } from './subscribe'

export function CalendarSubscribePage() {
  const club = useClubIdentity()
  const teams = useTeams()
  const [teamId, setTeamId] = useState('')
  const [copied, setCopied] = useState<boolean | null>(null)

  if (!env.hasBackend) {
    return (
      <Page>
        <PageHeader title="Calendrier du club" back={{ to: '/', label: 'Accueil' }} />
        <Notice>Le calendrier n’est pas disponible dans cette version de l’app.</Notice>
      </Page>
    )
  }

  const team = teams.data?.find((t) => String(t.id) === teamId)
  const feed = calendarFeedUrl(env.supabaseUrl, team?.id)
  const name = team ? `${club.shortName} · ${team.name}` : club.name

  return (
    <Page>
      <PageHeader
        title="Le calendrier dans ton agenda"
        subtitle="Abonne-toi une fois : les nouveaux matchs et les changements d’horaire arrivent tout seuls dans ton téléphone."
        back={{ to: '/', label: 'Accueil' }}
      />

      <Card>
        <Field label="Quelle équipe suivre ?">
          {(a) => (
            <Select {...a} value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">Toutes les équipes</option>
              {(teams.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <a className={buttonClass('primary', true)} href={webcalUrl(feed)}>
          <Smartphone size={20} aria-hidden="true" />
          iPhone, iPad ou Mac
        </a>
        <a className={buttonClass('secondary', true)} href={googleSubscribeUrl(feed)} target="_blank" rel="noreferrer">
          Google Agenda (Android)
        </a>
        <a className={buttonClass('secondary', true)} href={outlookSubscribeUrl(feed, name)} target="_blank" rel="noreferrer">
          Outlook
        </a>
        <Button
          variant="ghost"
          block
          onClick={() => {
            void copyText(feed).then(setCopied)
          }}
        >
          <Copy size={18} aria-hidden="true" />
          Copier le lien du calendrier
        </Button>
        {copied === true && <Notice tone="success">Lien copié : colle-le dans « Ajouter un calendrier › Depuis une URL ».</Notice>}
        {copied === false && <Notice tone="error">Copie impossible. Le lien : {feed}</Notice>}
      </Card>

      <Card title="Bon à savoir">
        <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: 'var(--space-2)' }}>
          <li>
            <strong>iPhone</strong> : appuie sur le bouton, puis sur « S’abonner ». Le calendrier apparaît dans l’app Calendrier.
          </li>
          <li>
            <strong>Android</strong> : Google Agenda s’ouvre dans le navigateur. Connecte-toi avec ton compte Google et valide
            « Ajouter ». Le calendrier apparaît ensuite dans l’app Agenda (si besoin : Paramètres › {name} › Synchroniser).
          </li>
          <li className={uiStyles.hint}>
            Google met parfois jusqu’à une journée à afficher les changements ; l’iPhone est plus rapide.
          </li>
        </ul>
      </Card>
    </Page>
  )
}
