/**
 * Mini-démos de la visite : de faux écrans animés des fonctionnalités existantes.
 * Les matchs et classements sont proches des vrais ; les personnes sont inventées.
 */
import { Check, Coffee, Link2, MessageCircle, Navigation, Share2, Smartphone, UserRoundPlus } from 'lucide-react'
import { Dot, Head, Pill, Row } from '../gift/demoParts'
import { cx, useSteps } from '../gift/demoSteps'
import g from '../gift/demos.module.css'
import s from './demos.module.css'

export function Match() {
  const step = useSteps(3, 1200)
  return (
    <>
      <Head title="Seniors A · Régional 1" sub="Dimanche 24 janvier" big={['J-5', 'J-5', 'J-5', 'J-5'][step]} />
      <div className={s.versus}>
        <span className={s.crest}>FCB</span>
        <b className="num">14:30</b>
        <span className={cx(s.crest, s.away)}>ERC</span>
      </div>
      <p className={s.center}>Reçoit Epernay Champagne RC</p>
      <div className={s.duo}>
        <span className={cx(g.action, s.inline, step >= 1 && g.pressed)}>
          <Navigation size={16} /> {step >= 1 ? 'En route' : 'Y aller'}
        </span>
        <span className={cx(g.action, step >= 2 && g.pressed)}>{step >= 2 ? 'Ajouté' : 'Agenda'}</span>
      </div>
    </>
  )
}

export function Agenda() {
  const step = useSteps(3, 1300)
  return (
    <div className={cx(g.lock, s.compact)}>
      <p className={cx(g.clock, 'num')}>18:05</p>
      <p>mercredi 20 janvier</p>
      <div className={cx(g.notif, step < 1 && g.above)}>
        <Dot tone="rouge">FCB</Dot>
        <span className={g.rowText}>
          <strong>Nouveau match</strong>
          <small>Seniors A – Epernay, dim. 24 janv.</small>
        </span>
      </div>
      <div className={cx(g.notif, step < 2 && g.above)}>
        <Dot tone="ciel">FCB</Dot>
        <span className={g.rowText}>
          <strong>Horaire modifié</strong>
          <small>Passé à 15 h : ton agenda a suivi.</small>
        </span>
      </div>
      <p className={cx(g.footnote, step < 3 && g.hidden)}>Abonné une fois, à jour pour toute la saison</p>
    </div>
  )
}

export function Classements() {
  const step = useSteps(3, 1100)
  const rows: [number, string, number][] = [
    [6, 'Uckange USAG', 19],
    [7, 'FC Bogny', 17],
    [8, 'Marnaval SC', 14],
  ]
  return (
    <>
      <Head
        title="Régional 1 · Seniors A"
        sub="13e journée"
        big={
          <>
            7<i>e</i>
          </>
        }
      />
      <ul>
        {rows.map(([rank, name, pts], i) => (
          <li key={name} className={cx(s.rank, name === 'FC Bogny' && s.us, step <= i && g.hidden)}>
            <b className="num">{rank}</b>
            <span>{name}</span>
            <b className="num">{pts}</b>
          </li>
        ))}
      </ul>
      <p className={cx(g.footnote, step < 3 && g.hidden)}>Mis à jour depuis la FFF</p>
    </>
  )
}

export function Equipe() {
  const step = useSteps(3, 1100)
  const teams = ['Seniors A', 'U15 A', 'U13 A']
  return (
    <>
      <p className={s.chips}>
        {teams.map((t, i) => (
          <span key={t} className={cx(s.chip, i === 1 && step >= 1 && s.on)}>
            {t}
          </span>
        ))}
      </p>
      <ul className={cx(step < 2 && g.hidden)}>
        <Row lead={<Dot tone="rouge">J</Dot>} title="Reçoit Epernay Champagne RC" sub="sam. 20 févr. à 14 h 00" />
        <Row lead={<Dot>5–3</Dot>} title="Victoire contre la Vallée de la Suippe" sub="sam. 12 déc." />
        <Row show={step >= 3} lead={<Dot tone="ciel">10e</Dot>} title="10e avec 7 points" sub="U15 Régional 2" />
      </ul>
    </>
  )
}

export function Actus() {
  const step = useSteps(3, 1200)
  return (
    <>
      <div className={s.newsCard}>
        <small>Événement</small>
        <b>Le grand loto du FC Bogny revient !</b>
      </div>
      <p className={cx(s.share, step < 1 && g.hidden)}>
        <span className={s.wa}>
          <MessageCircle size={20} />
        </span>
        <span className={s.fb}>f</span>
        <span className={s.sms}>
          <Share2 size={18} />
        </span>
        <span className={s.link}>
          <Link2 size={18} />
        </span>
      </p>
      <p className={cx(g.action, step >= 2 && g.pressed)}>{step >= 2 ? 'Envoyé au groupe des parents' : 'Partager'}</p>
    </>
  )
}

export function Carte() {
  const step = useSteps(2, 1500)
  return (
    <div className={s.card}>
      <div className={s.cardTop}>
        <span className={s.photo}>LM</span>
        <span>
          <b>Léo Martin</b>
          <small>Membre n° 12 · saison 2026-2027</small>
        </span>
      </div>
      <div className={s.qrRow}>
        <span className={cx(s.qr, step >= 1 && s.scan)} aria-hidden="true">
          {Array.from({ length: 49 }, (_, i) => (
            <i key={i} className={(i * 7 + (i % 5) * 3) % 4 === 0 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(i) ? s.on : undefined} />
          ))}
        </span>
        <span className={cx(s.valid, step < 2 && g.hidden)}>
          <Check size={22} /> Carte valide
        </span>
      </div>
    </div>
  )
}

export function Compo() {
  const step = useSteps(3, 1000)
  // Positions de départ (sur le banc), puis à leur poste
  const spots: [number, number][] = [
    [50, 86],
    [20, 64],
    [40, 68],
    [60, 68],
    [80, 64],
    [35, 42],
    [65, 42],
    [50, 18],
  ]
  return (
    <>
      <div className={s.pitch}>
        {spots.map(([x, y], i) => (
          <i key={i} style={step >= 1 ? { left: `${x}%`, top: `${y}%` } : { left: `${8 + i * 12}%`, top: '96%' }}>
            {[1, 2, 4, 5, 3, 8, 10, 9][i]}
          </i>
        ))}
      </div>
      <p className={cx(g.action, step >= 3 && g.pressed)}>{step >= 3 ? 'Image envoyée au groupe' : step >= 2 ? 'Partager l’image' : 'U13 A · samedi'}</p>
    </>
  )
}

export function Taches() {
  const step = useSteps(3, 1100)
  const tasks: [string, string][] = [
    ['Score à saisir', 'U13 A contre Revin'],
    ['Ajoute ta photo', 'Elle apparaît sur ta carte'],
    ['Compose ton onze d’idées', '24 idées pour la suite'],
  ]
  return (
    <>
      <Head title="À toi de jouer" big={3 - step} />
      <ul>
        {tasks.map(([t, sub], i) => (
          <Row key={t} lead={<Dot tone={step > i ? 'ciel' : 'rouge'}>{step > i ? <Check size={18} /> : i + 1}</Dot>} title={t} sub={step > i ? 'Fait' : sub} />
        ))}
      </ul>
      <p className={cx(g.footnote, step < 3 && g.hidden)}>Tout est en ordre. Bon match !</p>
    </>
  )
}

export function Buvette() {
  const step = useSteps(4, 1000)
  const items: [string, string][] = [
    ['2 cafés', '2,00 €'],
    ['1 crêpe', '2,50 €'],
    ['1 soda', '1,50 €'],
  ]
  return (
    <>
      <Head title="Buvette · Dimanche" sub="Hors ligne : ça marche quand même" big={<Coffee size={30} />} />
      <ul>
        {items.map(([n, p], i) => (
          <Row key={n} show={step > i} title={n} end={<b className="num">{p}</b>} />
        ))}
      </ul>
      <p className={cx(s.total, step < 3 && g.hidden)}>
        <span>Reçu 10 €</span>
        <b className="num">À rendre : 4,00 €</b>
      </p>
      <p className={cx(g.footnote, step < 4 && g.hidden)}>Le bilan réunit les ventes de tous les téléphones</p>
    </>
  )
}

export function Effectifs() {
  const step = useSteps(3, 1100)
  return (
    <>
      <Head title="Effectifs · U13 A" sub="18 joueurs" big={step >= 2 ? '2' : '18'} />
      <p className={s.chips}>
        <span className={cx(s.chip, step < 2 && s.on)}>Tous</span>
        <span className={cx(s.chip, step >= 2 && s.on)}>À vérifier</span>
      </p>
      <ul>
        <Row lead={<Dot>9</Dot>} title="Léo Martin" sub="Parent : Anne Martin" end={<Pill tone="ok">Photo OK</Pill>} show={step < 2} />
        <Row lead={<Dot tone="rouge">4</Dot>} title="Tom Petit" sub="Aucun parent" end={<Pill tone="non">Parent ?</Pill>} />
        <Row lead={<Dot tone="rouge">7</Dot>} title="Inès Colin" sub="Accord photo à demander" end={<Pill tone="attente">Photo ?</Pill>} />
      </ul>
      <p className={cx(g.action, step >= 1 && step < 2 && g.pressed)}>Importer une liste Excel</p>
    </>
  )
}

export function Invitations() {
  const step = useSteps(3, 1200)
  return (
    <>
      <Head title="Nouvelle invitation" sub="Valable 7 jours" big={<UserRoundPlus size={30} />} />
      <ul>
        <Row lead={<Dot tone="rouge">R</Dot>} title="Rôle : Coach" sub="Équipe U13 A" />
        <Row
          show={step >= 1}
          lead={
            <Dot tone="ciel">
              <Link2 size={18} />
            </Dot>
          }
          title="Lien prêt à envoyer"
          sub="Par WhatsApp ou SMS"
        />
        <Row
          show={step >= 3}
          lead={
            <Dot>
              <Check size={18} />
            </Dot>
          }
          title="Karim a rejoint l’app"
          sub="Coach des U13 A"
        />
      </ul>
      <p className={cx(g.action, step >= 2 && g.pressed)}>{step >= 2 ? 'Envoyé sur WhatsApp' : 'Créer le lien'}</p>
    </>
  )
}

export function Reseaux() {
  const step = useSteps(3, 1200)
  return (
    <>
      <div className={cx(s.post, step >= 1 && s.ready)}>
        <span className={s.postLogo}>FCB</span>
        <b>Les U15 A font tomber la Vallée de la Suippe, 5–3</b>
      </div>
      <p className={cx(g.footnote, step < 2 && g.hidden)}>Texte copié, hashtags compris</p>
      <p className={cx(g.action, step >= 3 && g.pressed)}>{step >= 3 ? 'Publié sur Facebook' : 'Partager l’image'}</p>
    </>
  )
}

export function Installer() {
  const step = useSteps(2, 1400)
  return (
    <>
      <div className={s.home}>
        {['#3a7bd5', '#34c759', '#ff9500', '#af52de', '#ff2d55', '#5ac8fa', '#8e8e93'].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <i className={cx(s.app, step < 1 && g.hidden)}>FCB</i>
      </div>
      <p className={cx(g.action, s.inline, step >= 2 && g.pressed)}>
        <Smartphone size={16} /> {step >= 2 ? 'Sur ton écran d’accueil' : 'Installer'}
      </p>
    </>
  )
}

export function Vestiaire() {
  const step = useSteps(3, 900)
  const tokens: [number, number, string][] = [
    [50, 16, 'Convocations'],
    [20, 34, 'Reports'],
    [80, 34, 'Covoiturage'],
  ]
  return (
    <>
      <div className={s.pitch}>
        {tokens.map(([x, y, label], i) => (
          <span key={label} className={cx(s.token, step <= i && g.hidden)} style={{ left: `${x}%`, top: `${y}%` }}>
            {label}
          </span>
        ))}
        <span className={s.token} style={{ left: '50%', top: '82%' }}>
          Vie privée
        </span>
      </div>
      <p className={cx(g.action, step >= 3 && g.pressed)}>{step >= 3 ? 'Onze envoyé !' : 'Je la veux'}</p>
    </>
  )
}
