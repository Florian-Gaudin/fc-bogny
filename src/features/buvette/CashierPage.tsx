import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BarChart3, CheckCircle2, Minus, Plus, Settings2, Trash2 } from 'lucide-react'
import { Button, Field, Input, Notice, Page, PageHeader, Segmented, Sheet, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatCents, parseEuros } from '../../lib/money'
import { useAuth } from '../auth/authContext'
import { newId } from '../tactics/logic'
import {
  METHOD_LABELS,
  addToCart,
  cartCount,
  cartTotal,
  changeDue,
  dayOf,
  removeOne,
  usefulShortcuts,
  type Cart,
  type PaymentMethod,
  type Sale,
} from './logic'
import { useAddSale, useProducts } from './store'
import { SyncStatus } from './SyncStatus'
import styles from './Buvette.module.css'

/** Vente horodatée maintenant, rangée dans la journée de Paris. */
function newSale(lines: Cart, method: PaymentMethod, receivedCents: number | null): Sale {
  const at = Date.now()
  return { id: newId(), at, day: dayOf(at), lines, totalCents: cartTotal(lines), method, receivedCents }
}

/** Caisse : gros boutons, panier, encaissement et rendu de monnaie. Fonctionne hors ligne. */
export function CashierPage() {
  const { products, isPending } = useProducts()
  const { isStaff } = useAuth()
  const addSale = useAddSale()
  const [cart, setCart] = useState<Cart>([])
  const [paying, setPaying] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(null), 4000)
    return () => clearTimeout(t)
  }, [done])

  if (isPending) return <Spinner />
  const active = (products ?? []).filter((p) => p.active)
  const total = cartTotal(cart)
  const count = cartCount(cart)
  const qtyOf = (id: string) => cart.find((l) => l.productId === id)?.qty ?? 0

  async function validate(method: PaymentMethod, receivedCents: number | null) {
    await addSale.mutateAsync(newSale(cart, method, receivedCents))
    const change = receivedCents !== null ? changeDue(total, receivedCents) : null
    setDone(`Vente de ${formatCents(total)} enregistrée${change ? ` · à rendre ${formatCents(change)}` : ''}.`)
    setCart([])
    setPaying(false)
  }

  return (
    <Page>
      <PageHeader title="Buvette" subtitle="Touche un produit pour l’ajouter. La caisse marche même sans réseau." />

      <nav className={styles.links} aria-label="Buvette">
        <Link to="/buvette/bilan" className={`${uiStyles.button} ${uiStyles.secondary} ${uiStyles.small}`}>
          <BarChart3 size={18} aria-hidden="true" />
          Bilan du jour
        </Link>
        {isStaff && (
          <Link to="/buvette/produits" className={`${uiStyles.button} ${uiStyles.ghost} ${uiStyles.small}`}>
            <Settings2 size={18} aria-hidden="true" />
            Produits et prix
          </Link>
        )}
      </nav>
      <SyncStatus />

      {done && (
        <Notice tone="success">
          <span className={styles.doneText}>{done}</span>
        </Notice>
      )}

      {active.length === 0 ? (
        <Notice>
          Aucun produit en vente. {isStaff ? <Link to="/buvette/produits">Ajoute les produits et leurs prix</Link> : 'Demande à un dirigeant de les ajouter'}.
        </Notice>
      ) : (
        <ul className={styles.grid}>
          {active.map((p) => {
            const qty = qtyOf(p.id)
            return (
              <li key={p.id}>
                <button type="button" className={styles.product} onClick={() => setCart((c) => addToCart(c, p))} aria-label={`${p.name}, ${formatCents(p.priceCents)}${qty ? `, ${qty} dans le panier` : ''}`}>
                  <span className={styles.emoji} aria-hidden="true">
                    {p.emoji || '•'}
                  </span>
                  <span className={styles.productName}>{p.name}</span>
                  <span className={`${styles.price} num`}>{formatCents(p.priceCents)}</span>
                  {qty > 0 && (
                    <span className={`${styles.qty} num`} aria-hidden="true">
                      {qty}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {cart.length > 0 && (
        <section className={styles.cart} aria-labelledby="cart-title">
          <div className={uiStyles.sectionHeader}>
            <h2 id="cart-title" className={uiStyles.sectionTitle}>
              Panier
            </h2>
            <button type="button" className={styles.clear} onClick={() => setCart([])}>
              <Trash2 size={16} aria-hidden="true" />
              Vider
            </button>
          </div>
          <ul className={styles.lines}>
            {cart.map((l) => (
              <li key={l.productId} className={styles.line}>
                <span className={styles.lineName}>
                  {l.emoji} {l.name}
                </span>
                <span className={styles.stepper}>
                  <button type="button" onClick={() => setCart((c) => removeOne(c, l.productId))} aria-label={`Un ${l.name} de moins`}>
                    <Minus size={20} aria-hidden="true" />
                  </button>
                  <span className={`${styles.lineQty} num`}>{l.qty}</span>
                  <button
                    type="button"
                    onClick={() => setCart((c) => addToCart(c, { id: l.productId, name: l.name, emoji: l.emoji, priceCents: l.unitCents, active: true }))}
                    aria-label={`Un ${l.name} de plus`}
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                </span>
                <span className={`${styles.lineTotal} num`}>{formatCents(l.unitCents * l.qty)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Barre d'encaissement, toujours à portée de pouce */}
      {cart.length > 0 && (
        <div className={styles.checkout} data-dock-banner>
          <span className={styles.checkoutText}>
            <span className={styles.checkoutCount}>{count} article{count > 1 ? 's' : ''}</span>
            <span className={`${styles.checkoutTotal} num`}>{formatCents(total)}</span>
          </span>
          <button type="button" className={styles.checkoutButton} onClick={() => setPaying(true)}>
            Encaisser
          </button>
        </div>
      )}

      <PaySheet open={paying} total={total} onClose={() => setPaying(false)} onValidate={validate} saving={addSale.isPending} />
    </Page>
  )
}

function PaySheet({
  open,
  total,
  saving,
  onClose,
  onValidate,
}: {
  open: boolean
  total: number
  saving: boolean
  onClose: () => void
  onValidate: (method: PaymentMethod, receivedCents: number | null) => Promise<void>
}) {
  const [method, setMethod] = useState<PaymentMethod>('especes')
  const [given, setGiven] = useState('')
  const [lastOpen, setLastOpen] = useState(open)
  if (open !== lastOpen) {
    // Nouvelle vente : on repart des espèces, sans montant saisi
    setLastOpen(open)
    if (open) {
      setMethod('especes')
      setGiven('')
    }
  }

  const received = method === 'especes' && given ? parseEuros(given) : null
  const change = received !== null ? changeDue(total, received) : null
  const short = method === 'especes' && received !== null && change === null

  return (
    <Sheet open={open} title="Encaisser" onClose={onClose}>
      <p className={styles.payTotal}>
        <span>Total</span>
        <span className="num">{formatCents(total)}</span>
      </p>
      <Segmented<PaymentMethod>
        label="Paiement"
        value={method}
        onChange={setMethod}
        options={(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((m) => ({ value: m, label: METHOD_LABELS[m] }))}
      />
      {method === 'especes' && (
        <>
          <Field label="Montant donné" optional hint="Pour calculer la monnaie à rendre.">
            {(a) => <Input {...a} inputMode="decimal" value={given} placeholder="0,00" onChange={(e) => setGiven(e.target.value)} />}
          </Field>
          <div className={styles.shortcuts}>
            <button type="button" className={styles.shortcut} onClick={() => setGiven(String(total / 100).replace('.', ','))}>
              Compte juste
            </button>
            {usefulShortcuts(total).map((c) => (
              <button key={c} type="button" className={`${styles.shortcut} num`} onClick={() => setGiven(String(c / 100))}>
                {c / 100} €
              </button>
            ))}
          </div>
          {change !== null && (
            <p className={styles.change} role="status">
              <span>À rendre</span>
              <span className="num">{formatCents(change)}</span>
            </p>
          )}
          {short && <Notice tone="error">Il manque {formatCents(total - (received ?? 0))}.</Notice>}
        </>
      )}
      <Button block loading={saving} disabled={short} onClick={() => void onValidate(method, received)}>
        <CheckCircle2 size={20} aria-hidden="true" />
        Valider la vente
      </Button>
      <p className={uiStyles.hint}>Simple enregistrement pour le bilan : aucun paiement n’est effectué par l’app.</p>
    </Sheet>
  )
}
