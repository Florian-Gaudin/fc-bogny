import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, X } from 'lucide-react'
import { Button, Card, Input, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { centsToDecimal, parseEuros } from '../../lib/money'
import { RequireStaff } from '../auth/guards'
import { newId } from '../tactics/logic'
import { DEFAULT_PRODUCTS, type Product } from './logic'
import { useProducts, useSaveProducts } from './store'
import styles from './Buvette.module.css'

interface Row {
  id: string
  name: string
  price: string
  emoji: string
  active: boolean
}

const toRow = (p: Product): Row => ({ id: p.id, name: p.name, price: centsToDecimal(p.priceCents), emoji: p.emoji, active: p.active })

/** Produits et prix de la caisse, dans l'ordre d'affichage (dirigeants). */
export function ProductsPage() {
  return (
    <RequireStaff>
      <Products />
    </RequireStaff>
  )
}

function Products() {
  const { products, isPending, syncing } = useProducts()
  // On attend la liste du club : modifier une copie ancienne écraserait les prix des autres
  if (isPending || syncing) return <Spinner />
  return <ProductsEditor key={(products ?? []).map((p) => p.id).join()} initial={(products ?? []).map(toRow)} />
}

function ProductsEditor({ initial }: { initial: Row[] }) {
  const save = useSaveProducts()
  const [rows, setRows] = useState(initial)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const set = (id: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
    setMessage(null)
  }
  const move = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const next = [...rs]
      const j = i + d
      if (j < 0 || j >= next.length) return rs
      ;[next[i], next[j]] = [next[j]!, next[i]!]
      return next
    })

  const invalid = rows.filter((r) => !r.name.trim() || parseEuros(r.price) === null)

  function submit() {
    if (invalid.length > 0) {
      setMessage({ tone: 'error', text: 'Chaque produit a besoin d’un nom et d’un prix (par exemple 2,50).' })
      return
    }
    const products: Product[] = rows.map((r) => ({ id: r.id, name: r.name.trim().slice(0, 30), priceCents: parseEuros(r.price)!, emoji: r.emoji.trim().slice(0, 8), active: r.active }))
    save.mutate(products, {
      onSuccess: () => setMessage({ tone: 'success', text: 'Enregistré pour toute la buvette. Les autres téléphones se mettent à jour à l’ouverture de la caisse.' }),
      onError: (err) => setMessage({ tone: 'error', text: `Produits non enregistrés. ${friendlyError(err)}` }),
    })
  }

  return (
    <Page>
      <PageHeader
        title="Produits et prix"
        subtitle="La même liste pour tous les téléphones de la buvette. Les ventes déjà faites gardent leur prix."
        back={{ to: '/buvette', label: 'Caisse' }}
      />

      <Card title="Produits">
        <ul className={styles.productRows}>
          {rows.map((r, i) => (
            <li key={r.id} className={r.active ? styles.productRow : `${styles.productRow} ${styles.inactive}`}>
              <Input aria-label={`Emoji de ${r.name || 'ce produit'}`} className={styles.emojiInput} value={r.emoji} maxLength={8} onChange={(e) => set(r.id, { emoji: e.target.value })} />
              <Input aria-label="Nom du produit" placeholder="Nom" value={r.name} maxLength={30} onChange={(e) => set(r.id, { name: e.target.value })} />
              <Input
                aria-label={`Prix de ${r.name || 'ce produit'} en euros`}
                className={styles.priceInput}
                inputMode="decimal"
                placeholder="0,00"
                value={r.price}
                aria-invalid={parseEuros(r.price) === null || undefined}
                onChange={(e) => set(r.id, { price: e.target.value })}
              />
              <span className={styles.rowTools}>
                <label className={styles.toggle}>
                  <input type="checkbox" checked={r.active} onChange={(e) => set(r.id, { active: e.target.checked })} />
                  En vente
                </label>
                <button type="button" className={styles.iconButton} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter ${r.name}`}>
                  <ArrowUp size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Descendre ${r.name}`}>
                  <ArrowDown size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} aria-label={`Supprimer ${r.name}`}>
                  <X size={18} aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
        <Button block variant="secondary" onClick={() => setRows((rs) => [...rs, { id: newId(), name: '', price: '', emoji: '', active: true }])}>
          <Plus size={20} aria-hidden="true" />
          Ajouter un produit
        </Button>
      </Card>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Button block onClick={submit} loading={save.isPending}>
        <Save size={20} aria-hidden="true" />
        Enregistrer les produits
      </Button>
      <Button block variant="ghost" onClick={() => setRows(DEFAULT_PRODUCTS.map((p) => toRow({ ...p, id: newId() })))}>
        <RotateCcw size={20} aria-hidden="true" />
        Revenir à la liste de départ
      </Button>
      <p className={uiStyles.hint}>Astuce : sur téléphone, le clavier des emojis s’ouvre avec la touche 😀 (ou le globe).</p>
    </Page>
  )
}
