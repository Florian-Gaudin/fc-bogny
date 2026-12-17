/**
 * Mini-démos du vestiaire des idées : de faux écrans animés, avec des données inventées.
 * `step` avance tout seul ; à la fin, la scène reste affichée puis recommence.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Bell, CalendarDays, Camera, Car, Check, CircleAlert, Goal, Heart, MapPin, Megaphone, Minus, Phone, Plus, Shirt, Snowflake, Trophy, X } from 'lucide-react'
import s from './demos.module.css'

function useSteps(last: number, ms: number): number {
  const [still] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (still) return
    // Dernière image tenue plus longtemps, pour avoir le temps de lire
    const id = window.setTimeout(() => setStep((v) => (v >= last ? 0 : v + 1)), step >= last ? 3200 : ms)
    return () => window.clearTimeout(id)
  }, [step, last, ms, still])
  return still ? last : step
}

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

function Row({ lead, title, sub, end, show = true }: { lead?: ReactNode; title: string; sub?: string; end?: ReactNode; show?: boolean }) {
  return (
    <li className={cx(s.row, !show && s.hidden)}>
      {lead}
      <span className={s.rowText}>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {end}
    </li>
  )
}

const Dot = ({ children, tone = 'noir' }: { children: ReactNode; tone?: 'noir' | 'rouge' | 'ciel' | 'gris' }) => <span className={cx(s.dot, s[tone])}>{children}</span>
const Pill = ({ children, tone }: { children: ReactNode; tone: 'ok' | 'non' | 'attente' | 'ciel' }) => <span className={cx(s.pill, s[tone])}>{children}</span>

function Head({ title, sub, big }: { title: string; sub?: string; big?: ReactNode }) {
  return (
    <header className={s.head}>
      <span>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {big !== undefined && <span className={cx(s.big, 'num')}>{big}</span>}
    </header>
  )
}

const Bar = ({ value, tone = 'rouge' }: { value: number; tone?: 'rouge' | 'ciel' | 'vert' }) => (
  <span className={s.bar}>
    <span className={s[`bar_${tone}`]} style={{ width: `${value}%` }} />
  </span>
)

/* ---------- Les 24 scènes ---------- */

export function Convocations() {
  const step = useSteps(5, 900)
  const players = [
    ['9', 'Léo', 'ok'],
    ['4', 'Tom', 'ok'],
    ['7', 'Inès', 'non'],
    ['1', 'Hugo', 'ok'],
  ] as const
  return (
    <>
      <Head title="Samedi · Villers-Semeuse" sub="RDV 13 h 15 au stade" big={<>{[5, 6, 7, 7, 8, 8][step]}<i>/12</i></>} />
      <ul>
        {players.map(([n, name, answer], i) => (
          <Row key={name} lead={<Dot>{n}</Dot>} title={name} end={step > i ? <Pill tone={answer}>{answer === 'ok' ? 'Présent' : 'Absente'}</Pill> : <Pill tone="attente">En attente</Pill>} />
        ))}
      </ul>
      <p className={cx(s.action, step >= 5 && s.pressed)}>{step >= 5 ? 'Relance envoyée aux 3 autres' : 'Relancer les sans-réponse'}</p>
    </>
  )
}

export function Reports() {
  const step = useSteps(3, 1300)
  return (
    <div className={s.lock}>
      <p className={cx(s.clock, 'num')}>08:12</p>
      <p>samedi 16 janvier</p>
      <div className={cx(s.notif, step < 1 && s.above)}>
        <Dot tone="rouge">
          <Bell size={18} />
        </Dot>
        <span className={s.rowText}>
          <strong>Match reporté</strong>
          <small>U13 A – Revin : terrain gelé. Nouvelle date bientôt.</small>
        </span>
      </div>
      <div className={cx(s.notif, step < 2 && s.above)}>
        <Dot tone="ciel">
          <CalendarDays size={18} />
        </Dot>
        <span className={s.rowText}>
          <strong>Ton agenda est à jour</strong>
          <small>Le match de 14 h a été retiré.</small>
        </span>
      </div>
      <p className={cx(s.footnote, step < 3 && s.hidden)}>
        <Snowflake size={16} /> 64 personnes prévenues en 3 secondes
      </p>
    </div>
  )
}

export function Covoiturage() {
  const step = useSteps(4, 1000)
  const seats = (total: number, taken: number) => (
    <span className={s.seats}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < taken ? s.taken : undefined} />
      ))}
    </span>
  )
  return (
    <>
      <Head title="Départ pour Sedan" sub="Samedi, 12 h 45 · parking du stade" big={`${[5, 6, 7, 8, 9][step]}`} />
      <ul>
        <Row lead={<Dot tone="rouge"><Car size={18} /></Dot>} title="Karim" sub="4 places" end={seats(4, Math.min(4, 2 + step))} />
        <Row lead={<Dot><Car size={18} /></Dot>} title="Anne" sub="3 places" end={seats(3, step >= 3 ? 3 : 2)} />
        <Row lead={<Dot tone="ciel"><Car size={18} /></Dot>} title="Julien" sub="4 places" end={seats(4, step >= 4 ? 2 : 1)} />
      </ul>
      <p className={cx(s.action, step >= 2 && s.pressed)}>{step >= 2 ? 'Place réservée avec Karim' : 'Réserver une place'}</p>
    </>
  )
}

export function Dossiers() {
  const step = useSteps(4, 1000)
  const done = [61, 68, 79, 88, 96][step]!
  return (
    <>
      <div className={s.donutWrap}>
        <span className={s.donut} style={{ '--v': `${done}%` } as CSSProperties}>
          <b className="num">{done} %</b>
        </span>
        <span className={s.rowText}>
          <strong>Dossiers complets</strong>
          <small>124 licenciés · saison 2027-2028</small>
        </span>
      </div>
      <ul>
        <Row title="Léo Martin" sub="Licence validée" end={<Pill tone="ok">En règle</Pill>} />
        <Row title="Tom Petit" sub={step >= 2 ? 'Cotisation réglée' : 'Cotisation : 60 € sur 120 €'} end={step >= 2 ? <Pill tone="ok">En règle</Pill> : <Pill tone="attente">Partiel</Pill>} />
        <Row title="Inès Colin" sub={step >= 4 ? 'Certificat reçu' : 'Certificat manquant'} end={step >= 4 ? <Pill tone="ok">En règle</Pill> : <Pill tone="non">Bloqué</Pill>} />
      </ul>
    </>
  )
}

export function Benevoles() {
  const step = useSteps(4, 1000)
  const slots: [string, string, string | null, number][] = [
    ['Buvette', '13 h – 15 h', 'Marie', 1],
    ['Buvette', '15 h – 17 h', 'Patrick', 2],
    ['Arbitre de touche', '14 h 30', 'Yanis', 3],
    ['Lavage des maillots', 'dimanche', 'Sophie', 4],
  ]
  return (
    <>
      <Head title="Dimanche, Seniors A" sub="4 coups de main à donner" big={<>{Math.min(step, 4)}<i>/4</i></>} />
      <ul>
        {slots.map(([job, time, who, at]) => (
          <Row key={job + time} title={job} sub={time} end={step >= at ? <Pill tone="ok">{who}</Pill> : <Pill tone="ciel">Je prends</Pill>} />
        ))}
      </ul>
      <p className={cx(s.footnote, step < 4 && s.hidden)}>
        <Heart size={16} /> Équipe au complet. Merci !
      </p>
    </>
  )
}

export function Direct() {
  const step = useSteps(4, 1300)
  const score = ['0 – 0', '1 – 0', '1 – 1', '2 – 1', '2 – 1'][step]
  const goals: [string, string, number][] = [
    ['12’', 'But ! Léo, du gauche', 1],
    ['38’', 'Égalisation de Revin', 2],
    ['74’', 'BUT ! Tom, de la tête', 3],
  ]
  return (
    <>
      <p className={s.live}>
        <i /> En direct · {['3’', '12’', '38’', '74’', '89’'][step]}
      </p>
      <p key={score} className={cx(s.score, 'num')}>
        {score}
      </p>
      <p className={s.teams}>
        <span>FC Bogny</span>
        <span>US Revin</span>
      </p>
      <ul>
        {goals.map(([min, text, at]) => (
          <Row key={min} show={step >= at} lead={<Dot tone={text.includes('Revin') ? 'gris' : 'rouge'}><Goal size={18} /></Dot>} title={text} sub={min} />
        ))}
      </ul>
    </>
  )
}

export function Inscription() {
  const step = useSteps(4, 1000)
  const tasks = ['Identité de l’enfant', 'Photo et papiers', 'Questionnaire de santé signé', 'Cotisation : 3 × 40 €']
  return (
    <>
      <Head title="Inscrire Lina en U11" sub={step >= 4 ? 'Terminé !' : `Étape ${step + 1} sur 4`} />
      <Bar value={step * 25} tone="vert" />
      <ul>
        {tasks.map((t, i) => (
          <Row key={t} lead={<span className={cx(s.tick, step > i && s.ticked)}>{step > i && <Check size={18} />}</span>} title={t} />
        ))}
      </ul>
      <p className={cx(s.action, step >= 4 && s.pressed)}>{step >= 4 ? 'Dossier envoyé au club' : 'Continuer'}</p>
    </>
  )
}

export function Entrainements() {
  const step = useSteps(3, 1500)
  const days: [string, string, string, string][] = [
    ['lun.', 'Seniors', '19 h', 'Malicet'],
    ['mar.', 'U15', '18 h', 'Synthétique'],
    ['mer.', 'U11 · U13', '14 h', 'Malicet'],
    ['ven.', 'Seniors', '19 h', 'Malicet'],
  ]
  return (
    <>
      <Head title="Cette semaine" sub="Horaires et terrains" />
      <ul>
        {days.map(([d, team, h, place], i) => (
          <Row key={d} lead={<Dot tone={i === step ? 'rouge' : 'gris'}>{d}</Dot>} title={`${team} · ${h}`} sub={i === 1 && step === 3 ? 'Annulé : terrain pris' : place} end={i === 1 && step === 3 ? <Pill tone="non">Annulé</Pill> : i === step ? <Pill tone="ciel">Aujourd’hui</Pill> : undefined} />
        ))}
      </ul>
    </>
  )
}

export function Presences() {
  const step = useSteps(9, 420)
  const kids = ['Léo', 'Tom', 'Inès', 'Hugo', 'Lina', 'Noé', 'Adam', 'Zoé', 'Max']
  return (
    <>
      <Head title="Entraînement U13" sub="Mercredi, 14 h" big={<>{kids.filter((k, i) => i < step && k !== 'Hugo').length}<i>/9</i></>} />
      <ul className={s.faces}>
        {kids.map((k, i) => (
          <li key={k} className={i < step ? (k === 'Hugo' ? s.away : s.here) : undefined}>
            <span>{i < step ? k === 'Hugo' ? <X size={22} /> : <Check size={22} /> : k.charAt(0)}</span>
            {k}
          </li>
        ))}
      </ul>
      <p className={cx(s.footnote, step < 9 && s.hidden)}>Assiduité du mois : 91 %</p>
    </>
  )
}

export function Messages() {
  const step = useSteps(3, 1400)
  const targets = ['Parents U13', 'Éducateurs', 'Seniors']
  return (
    <>
      <p className={s.label}>À qui ?</p>
      <p className={s.chips}>
        {targets.map((t, i) => (
          <span key={t} className={step >= 1 && i === 0 ? s.chipOn : undefined}>
            {t}
          </span>
        ))}
      </p>
      <p className={cx(s.bubble, step < 2 && s.hidden)}>Goûter de Noël mercredi après l’entraînement. Qui apporte un gâteau ?</p>
      <p className={cx(s.action, step >= 3 && s.pressed)}>{step >= 3 ? 'Reçu par 23 parents' : 'Envoyer'}</p>
      <p className={cx(s.footnote, step < 3 && s.hidden)}>
        <Megaphone size={16} /> Et par personne d’autre
      </p>
    </>
  )
}

export function HommeDuMatch() {
  const step = useSteps(4, 900)
  const votes = [
    ['Léo', [20, 34, 41, 52, 58]],
    ['Tom', [30, 33, 35, 29, 27]],
    ['Hugo', [12, 14, 13, 12, 15]],
  ] as const
  return (
    <>
      <Head title="Qui a fait le match ?" sub={step >= 4 ? 'Vote terminé' : 'Fin du vote à 20 h'} big={[9, 17, 26, 38, 47][step]} />
      <ul className={s.poll}>
        {votes.map(([name, v], i) => (
          <li key={name}>
            <span>
              <strong>
                {name} {step >= 4 && i === 0 && <Trophy size={18} />}
              </strong>
              <b className="num">{v[step]} %</b>
            </span>
            <Bar value={v[step]!} tone={i === 0 ? 'rouge' : 'ciel'} />
          </li>
        ))}
      </ul>
    </>
  )
}

export function Pronostics() {
  const step = useSteps(4, 900)
  return (
    <>
      <Head title="FC Bogny – Epernay" sub="Ton prono" />
      <p className={s.guess}>
        <Minus size={20} />
        <b className="num">{Math.min(step, 2)}</b>
        <Plus size={20} />
        <i>–</i>
        <Minus size={20} />
        <b className="num">{step >= 3 ? 1 : 0}</b>
        <Plus size={20} />
      </p>
      <ul>
        <Row lead={<Dot tone="rouge">1</Dot>} title={step >= 4 ? 'Le président' : 'Le boulanger'} end={<b className="num">{step >= 4 ? 41 : 40} pts</b>} />
        <Row lead={<Dot>2</Dot>} title={step >= 4 ? 'Le boulanger' : 'Le président'} end={<b className="num">{step >= 4 ? 40 : 38} pts</b>} />
        <Row lead={<Dot tone="gris">3</Dot>} title="Mamie Jo" end={<b className="num">36 pts</b>} />
      </ul>
    </>
  )
}

export function Saison() {
  const step = useSteps(4, 800)
  const at = (n: number) => Math.round((n * step) / 4)
  const form = [3, 5, 4, 7, 6, 9, 8]
  return (
    <>
      <Head title="Léo · n° 9" sub="U13 A, attaquant" />
      <p className={s.stats}>
        <span>
          <b className="num">{at(14)}</b>matchs
        </span>
        <span>
          <b className="num">{at(11)}</b>buts
        </span>
        <span>
          <b className="num">{at(6)}</b>passes
        </span>
      </p>
      <p className={s.chart}>
        {form.map((v, i) => (
          <i key={i} style={{ height: `${(step > 0 ? v : 0) * 10}%`, transitionDelay: `${i * 70}ms` }} />
        ))}
      </p>
      <p className={cx(s.footnote, step < 4 && s.hidden)}>
        <Trophy size={16} /> Meilleur buteur de l’équipe
      </p>
    </>
  )
}

export function Evenements() {
  const step = useSteps(4, 900)
  const seats = [86, 102, 121, 143, 150][step]!
  return (
    <>
      <p className={s.poster}>
        <small>Samedi 6 février</small>
        <b>Soirée choucroute</b>
      </p>
      <Head title={step >= 4 ? 'Complet !' : 'Places réservées'} big={<>{seats}<i>/150</i></>} />
      <Bar value={(seats / 150) * 100} />
      <ul>
        <Row title="Famille Martin" sub="4 adultes, 2 enfants" end={<Pill tone="ok">Réservé</Pill>} />
        <Row show={step >= 2} title="Table des vétérans" sub="10 personnes" end={<Pill tone="ok">Réservé</Pill>} />
      </ul>
    </>
  )
}

export function TableauDeBord() {
  const step = useSteps(3, 900)
  return (
    <>
      <Head title="Bonjour Président" sub="Lundi 18 janvier" />
      <div className={s.kpis}>
        <p>
          <b className="num">{[0, 88, 124, 124][step]}</b>licenciés
        </p>
        <p>
          <b className="num">{['0', '1 900', '3 240', '3 240'][step]} €</b>ce mois-ci
        </p>
        <p>
          <b className="num">{[0, 3, 5, 5][step]}</b>victoires ce week-end
        </p>
        <p>
          <b className="num">{[0, 60, 92, 92][step]} %</b>de dossiers en règle
        </p>
      </div>
      <ul>
        <Row show={step >= 3} lead={<Dot tone="rouge"><CircleAlert size={18} /></Dot>} title="2 cotisations en retard" sub="Relancer en un geste" />
      </ul>
    </>
  )
}

export function Tresorerie() {
  const step = useSteps(3, 1100)
  const months: [string, number, number][] = [
    ['Oct.', 70, 45],
    ['Nov.', 52, 38],
    ['Déc.', 88, 40],
  ]
  return (
    <>
      <Head title="Solde du club" big={['4 100 €', '4 820 €', '5 310 €', '6 240 €'][step]} />
      <div className={s.months}>
        {months.map(([m, up, down], i) => (
          <span key={m}>
            <i className={s.up} style={{ height: step > i ? `${up}%` : 0 }} />
            <i className={s.down} style={{ height: step > i ? `${down}%` : 0 }} />
            <small>{m}</small>
          </span>
        ))}
      </div>
      <ul>
        <Row title="Buvette, dimanche" end={<Pill tone="ok">+ 312 €</Pill>} />
        <Row title="Jeu de maillots U11" end={<Pill tone="non">– 280 €</Pill>} />
      </ul>
    </>
  )
}

export function Terrains() {
  const step = useSteps(3, 1200)
  return (
    <>
      <Head title="Samedi au stade" sub={step >= 3 ? 'Aucun conflit' : 'Trois équipes reçoivent'} />
      <div className={s.fields}>
        <span className={s.hours}>
          <small>13 h</small>
          <small>15 h</small>
          <small>17 h</small>
        </span>
        <p>
          <small>Terrain Malicet</small>
          <i style={{ left: '2%', width: '34%' }} className={s.red}>U13 A</i>
          <i style={{ left: step >= 3 ? '66%' : '30%', width: '32%' }} className={cx(s.blue, step === 1 && s.clash, step === 2 && s.clash)}>U15 A</i>
        </p>
        <p>
          <small>Synthétique</small>
          <i style={{ left: '20%', width: '36%' }} className={s.black}>Seniors F</i>
        </p>
        <p>
          <small>Vestiaires</small>
          <i style={{ left: '2%', width: '30%' }} className={s.red}>1 et 2</i>
          <i style={{ left: '36%', width: '26%' }} className={s.black}>3 et 4</i>
          <i style={{ left: '66%', width: '32%' }} className={s.blue}>1 et 2</i>
        </p>
      </div>
      <p className={s.footnote}>{step < 3 && step > 0 ? 'Deux matchs en même temps : on décale ?' : step >= 3 ? 'U15 A déplacés à 17 h' : ' '}</p>
    </>
  )
}

export function Sponsors() {
  const step = useSteps(3, 1200)
  const logos = ['Garage Petit', 'Boucherie Colin', 'Fleurs & Co']
  return (
    <>
      <p className={s.label}>Ils soutiennent le club</p>
      <p className={s.logo} key={step}>
        {logos[step % 3]}
      </p>
      <ul>
        <Row title="Panneau au stade" end={<Pill tone="ok">Posé</Pill>} />
        <Row title="Logo sur l’affiche du loto" end={step >= 2 ? <Pill tone="ok">Fait</Pill> : <Pill tone="attente">À faire</Pill>} />
        <Row title="Contrat Garage Petit" sub="Se termine en juin" end={step >= 3 ? <Pill tone="ciel">Rappel prévu</Pill> : undefined} />
      </ul>
    </>
  )
}

export function Album() {
  const step = useSteps(6, 600)
  return (
    <>
      <Head title="U13 A – Revin" sub="Samedi · 48 photos" />
      <div className={s.album}>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={cx(s[`photo${i}`], step <= i && s.hidden)}>
            <Camera size={22} />
          </span>
        ))}
      </div>
      <p className={cx(s.footnote, step < 6 && s.hidden)}>
        <Check size={16} /> 2 photos masquées : accord non donné
      </p>
    </>
  )
}

export function Famille() {
  const step = useSteps(3, 1300)
  const kid = step % 2
  return (
    <>
      <p className={s.chips}>
        <span className={kid === 0 ? s.chipOn : undefined}>Léo · U13</span>
        <span className={kid === 1 ? s.chipOn : undefined}>Lina · U9</span>
      </p>
      <ul key={kid}>
        {kid === 0 ? (
          <>
            <Row lead={<Dot tone="rouge">sam.</Dot>} title="Match à Villers-Semeuse" sub="RDV 13 h 15" end={<Pill tone="ok">Présent</Pill>} />
            <Row lead={<Dot>mer.</Dot>} title="Entraînement" sub="14 h, stade Malicet" />
          </>
        ) : (
          <>
            <Row lead={<Dot tone="rouge">dim.</Dot>} title="Plateau à Nouzonville" sub="RDV 9 h 30" end={<Pill tone="attente">À répondre</Pill>} />
            <Row lead={<Dot>mer.</Dot>} title="Entraînement" sub="15 h 30, stade Malicet" />
          </>
        )}
      </ul>
      <p className={s.footnote}>Papa, maman et mamie voient la même chose</p>
    </>
  )
}

export function Contacts() {
  const step = useSteps(3, 1300)
  return (
    <>
      <p className={cx(s.bubble, s.ask)}>Je voudrais inscrire ma fille, elle a 8 ans…</p>
      <div className={cx(s.contact, step < 1 && s.hidden)}>
        <Dot tone="rouge">SB</Dot>
        <span className={s.rowText}>
          <strong>Sofia, école de foot</strong>
          <small>Répond le soir et le mercredi</small>
        </span>
      </div>
      <p className={cx(s.two, step < 2 && s.hidden)}>
        <span>
          <Phone size={18} /> Appeler
        </span>
        <span>
          <MapPin size={18} /> Venir essayer
        </span>
      </p>
      <p className={cx(s.footnote, step < 3 && s.hidden)}>Premier entraînement offert, mercredi 15 h 30</p>
    </>
  )
}

export function Materiel() {
  const step = useSteps(3, 1200)
  return (
    <>
      <Head title="Le local" sub="Inventaire en temps réel" />
      <ul>
        <Row lead={<Dot tone="rouge"><Shirt size={18} /></Dot>} title="Chasubles jaunes" sub={step >= 1 ? 'Chez Karim, depuis mardi' : 'Au local'} end={step >= 1 ? <Pill tone="attente">Sorties</Pill> : <Pill tone="ok">12</Pill>} />
        <Row lead={<Dot><Goal size={18} /></Dot>} title="Ballons taille 4" sub={step >= 2 ? 'Stock bas' : 'Au local'} end={<Pill tone={step >= 2 ? 'non' : 'ok'}>{step >= 2 ? 4 : 9}</Pill>} />
        <Row lead={<Dot tone="ciel"><Shirt size={18} /></Dot>} title="Maillots U11" sub="Au lavage chez Sophie" end={<Pill tone="ciel">14</Pill>} />
      </ul>
      <p className={cx(s.action, step >= 3 && s.pressed)}>{step >= 3 ? 'Ajouté à la liste d’achats' : 'Racheter des ballons'}</p>
    </>
  )
}

export function Boutique() {
  const step = useSteps(3, 1200)
  return (
    <>
      <div className={s.shop}>
        <span className={s.scarf}>
          <b>FC BOGNY</b>
        </span>
        <span className={s.jersey}>
          <Shirt size={92} strokeWidth={1.2} />
          <b className="num">1906</b>
        </span>
      </div>
      <Head title="Maillot des Rouges" sub="Retrait au club-house" big="35 €" />
      <p className={s.chips}>
        {['S', 'M', 'L', 'XL'].map((t, i) => (
          <span key={t} className={step >= 1 && i === 2 ? s.chipOn : undefined}>
            {t}
          </span>
        ))}
      </p>
      <p className={cx(s.action, step >= 2 && s.pressed)}>{step >= 2 ? 'Réservé : prêt samedi' : 'Réserver'}</p>
    </>
  )
}

export function Recap() {
  const step = useSteps(5, 700)
  const results: [string, string, string][] = [
    ['Seniors A', '2–1', 'ok'],
    ['U15 A', '5–3', 'ok'],
    ['Seniors F', '3–3', 'attente'],
    ['U13 A', '1–0', 'ok'],
  ]
  return (
    <>
      <div className={s.recap}>
        <b>Le week-end des Rouges</b>
        <ul>
          {results.map(([team, score, tone], i) => (
            <li key={team} className={step <= i ? s.hidden : undefined}>
              <span>{team}</span>
              <b className="num">{score}</b>
              <i className={s[`dot_${tone}`]} />
            </li>
          ))}
        </ul>
      </div>
      <p className={cx(s.action, step >= 5 && s.pressed)}>{step >= 5 ? 'Publié dimanche à 20 h' : 'Image créée toute seule'}</p>
    </>
  )
}
