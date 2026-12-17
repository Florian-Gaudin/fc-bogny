import { useState } from 'react'
import { FileSpreadsheet, Undo2 } from 'lucide-react'
import { Button, Card, Field, Notice, Page, PageHeader, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { downloadCsv } from '../../lib/csv'
import { formatCents } from '../../lib/money'
import { useNow } from '../../lib/useNow'
import { METHOD_LABELS, dayOf, salesDays, salesRows, summarize, summaryRows, type PaymentMethod, type Sale } from './logic'
import { useDeleteSale, useSales } from './store'
import { SyncStatus } from './SyncStatus'
import styles from './Buvette.module.css'

const dayLabel = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const timeLabel = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })

function prettyDay(day: string): string {
  return dayLabel.format(new Date(`${day}T12:00:00Z`))
}

/** Bilan d'une journée : ventes par produit, par moyen de paiement, export pour Excel. */
export function ReportPage() {
  const sales = useSales()
  const remove = useDeleteSale()
  const now = useNow(60_000)
  const today = dayOf(now.getTime())
  const [day, setDay] = useState(today)
  const [confirm, setConfirm] = useState<string | null>(null)

  if (sales.isPending) return <Spinner />
  const all = sales.data ?? []
  const days = [...new Set([today, ...salesDays(all)])].sort().reverse()
  const summary = summarize(day, all)
  const ofDay = all.filter((s) => s.day === day).sort((a, b) => b.at - a.at)

  return (
    <Page>
      <PageHeader title="Bilan de la buvette" subtitle={prettyDay(day)} back={{ to: '/buvette', label: 'Caisse' }} />
      <SyncStatus />

      <Field label="Journée">
        {(a) => (
          <Select {...a} value={day} onChange={(e) => setDay(e.target.value)}>
            {days.map((d) => (
              <option key={d} value={d}>
                {prettyDay(d)}
                {d === today ? ' (aujourd’hui)' : ''}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <div className={styles.kpis}>
        <p className={styles.kpiMain}>
          <span>Total</span>
          <span className="num">{formatCents(summary.totalCents)}</span>
        </p>
        <p className={styles.kpi}>
          <span className="num">{summary.salesCount}</span>
          <span>vente{summary.salesCount > 1 ? 's' : ''}</span>
        </p>
        <p className={styles.kpi}>
          <span className="num">{summary.itemsCount}</span>
          <span>article{summary.itemsCount > 1 ? 's' : ''}</span>
        </p>
      </div>

      {summary.salesCount === 0 ? (
        <Notice>Aucune vente ce jour-là.</Notice>
      ) : (
        <>
          <Card title="Par moyen de paiement">
            <ul className={styles.table}>
              {(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((m) => (
                <li key={m}>
                  <span>{METHOD_LABELS[m]}</span>
                  <span className="num">{formatCents(summary.byMethod[m])}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Par produit">
            <ul className={styles.table}>
              {summary.products.map((p) => (
                <li key={`${p.name}-${p.totalCents}`}>
                  <span>
                    {p.emoji} {p.name}
                  </span>
                  <span className={`${styles.tableQty} num`}>× {p.qty}</span>
                  <span className="num">{formatCents(p.totalCents)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Export pour Excel">
            <Button block variant="secondary" onClick={() => downloadCsv(`buvette-bilan-${day}.csv`, summaryRows(summary))}>
              <FileSpreadsheet size={20} aria-hidden="true" />
              Bilan de la journée (CSV)
            </Button>
            <Button block variant="ghost" onClick={() => downloadCsv(`buvette-ventes-${day}.csv`, salesRows(ofDay))}>
              <FileSpreadsheet size={20} aria-hidden="true" />
              Détail des ventes (CSV)
            </Button>
          </Card>

          <Card title="Ventes">
            <ul className={styles.sales}>
              {ofDay.map((s) => (
                <SaleItem
                  key={s.id}
                  sale={s}
                  confirming={confirm === s.id}
                  onAsk={() => setConfirm(s.id)}
                  onCancel={() => setConfirm(null)}
                  onDelete={() => remove.mutate(s.id, { onSuccess: () => setConfirm(null) })}
                />
              ))}
            </ul>
            <p className={uiStyles.hint}>Une erreur de saisie ? Annule la vente : elle disparaît du bilan, sur toutes les caisses.</p>
          </Card>
        </>
      )}
    </Page>
  )
}

function SaleItem({ sale, confirming, onAsk, onCancel, onDelete }: { sale: Sale; confirming: boolean; onAsk: () => void; onCancel: () => void; onDelete: () => void }) {
  return (
    <li className={styles.sale}>
      <span className={`${styles.saleTime} num`}>{timeLabel.format(new Date(sale.at))}</span>
      <span className={styles.saleMain}>
        <span>{sale.lines.map((l) => `${l.qty} ${l.name}`).join(', ')}</span>
        <span className={uiStyles.hint}>{METHOD_LABELS[sale.method]}</span>
      </span>
      <span className={`${styles.saleTotal} num`}>{formatCents(sale.totalCents)}</span>
      {confirming ? (
        <span className={styles.saleConfirm}>
          <Button small variant="danger" onClick={onDelete}>
            Annuler la vente
          </Button>
          <Button small variant="ghost" onClick={onCancel}>
            Garder
          </Button>
        </span>
      ) : (
        <button type="button" className={styles.undo} onClick={onAsk} aria-label={`Annuler la vente de ${timeLabel.format(new Date(sale.at))}`}>
          <Undo2 size={18} aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
