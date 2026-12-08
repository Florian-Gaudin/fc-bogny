import { useId, useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { buildIcs, downloadIcs, googleCalendarUrl } from './calendar'
import { matchToCalendarEvent } from './format'
import type { MatchWithTeam } from './api'
import styles from './MatchCard.module.css'

interface AddToCalendarProps {
  match: MatchWithTeam
  clubShortName: string
}

export function AddToCalendar({ match, clubShortName }: AddToCalendarProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const appUrl = `${window.location.origin}${import.meta.env.BASE_URL}`
  const event = matchToCalendarEvent(match, clubShortName, appUrl)

  return (
    <div className={styles.calendar}>
      <button
        type="button"
        className={styles.action}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Ajouter à mon agenda"
        onClick={() => setOpen((v) => !v)}
      >
        <CalendarPlus size={20} aria-hidden="true" />
        Agenda
      </button>
      {open && (
        <div id={panelId} className={styles.calendarOptions}>
          <a className={styles.option} href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
            Google Agenda
          </a>
          <button
            type="button"
            className={styles.option}
            onClick={() => downloadIcs(`match-${match.id}.ics`, buildIcs([event]))}
          >
            iPhone / Outlook
          </button>
        </div>
      )}
    </div>
  )
}
