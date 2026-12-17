import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Card, Page, PageHeader } from '../../components/ui'
import { useAuth } from '../auth/authContext'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import styles from './GuidePage.module.css'

/** Mode d'emploi des dirigeants, sur une page : démarrer, puis une réponse par question. */
export function Component() {
  return (
    <RequireStaff>
      <Guide />
    </RequireStaff>
  )
}

function Go({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.go}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  )
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details name="guide" className={styles.topic}>
      <summary>
        {title}
        <ChevronDown size={20} aria-hidden="true" />
      </summary>
      <div className={styles.answer}>{children}</div>
    </details>
  )
}

function Guide() {
  const club = useClubIdentity()
  const { isPresident } = useAuth()

  useEffect(() => {
    document.title = `Guide · ${club.shortName}`
  }, [club.shortName])

  return (
    <Page>
      <PageHeader title="Guide" subtitle="L’essentiel pour faire vivre l’app du club." />

      <Card title="Pour démarrer">
        <ol className={styles.steps}>
          <li>
            <strong>Installe l’app</strong>
            <span>Elle s’ouvrira d’un geste, comme les autres.</span>
            <Go to="/installer">Installer</Go>
          </li>
          <li>
            <strong>Invite {isPresident ? 'tes dirigeants et tes coachs' : 'tes joueurs et tes coachs'}</strong>
            <span>Crée un lien et envoie-le sur WhatsApp. La personne reçoit tout de suite le bon rôle.</span>
            <Go to="/admin/invitations">Inviter</Go>
          </li>
          <li>
            <strong>Affiche le QR code au club-house</strong>
            <span>Une affiche A4 prête à imprimer, pour que chacun installe l’app.</span>
            <Go to="/installer/affiche">Voir l’affiche</Go>
          </li>
          <li>
            <strong>Règle les prix de la buvette</strong>
            <span>Ils sont valables pour tous les téléphones de la buvette.</span>
            <Go to="/buvette/produits">Produits et prix</Go>
          </li>
        </ol>
      </Card>

      <section className={styles.topics} aria-label="Questions fréquentes">
        <Topic title="Les matchs, les scores et les classements">
          <p>
            Tu n’as rien à saisir : ils viennent de la FFF. L’app se met à jour quand un dirigeant l’ouvre, au plus toutes les 6 heures. Un dirigeant
            doit donc l’ouvrir de temps en temps.
          </p>
          <p>
            Un score manque ? Touche « Saisir le score » dans les résultats. Si la FFF publie ensuite le sien, il remplace le tien. S’il manque un
            match, tu peux le créer toi-même.
          </p>
          <Go to="/admin/fff">Mettre à jour maintenant</Go>
          <Go to="/admin/matchs">Gérer les matchs</Go>
        </Topic>

        <Topic title="Les actus et les réseaux sociaux">
          <p>
            Écris l’actu depuis ton téléphone, avec une photo ou une affiche. Elle s’affiche sur l’accueil. L’app prépare ensuite une image et un
            texte à partager sur Facebook ou Instagram.
          </p>
          <p>Tu peux partir d’un résultat récent, garder un brouillon ou choisir une date de publication.</p>
          <Go to="/admin/actus">Gérer les actus</Go>
        </Topic>

        <Topic title="Les effectifs">
          <p>
            Une fiche par personne : équipe, téléphone, parents, droit à l’image. Pour aller vite, importe une liste copiée depuis Excel ou
            Footclubs. Les compos reprennent ces joueurs.
          </p>
          <p>Le filtre « À vérifier » montre ce qui manque, par exemple les accords photo à demander.</p>
          <Go to="/effectifs">Voir les effectifs</Go>
          <Go to="/effectifs/import">Importer une liste</Go>
        </Topic>

        <Topic title="Les comptes et les accès">
          <p>
            Un compte, c’est quelqu’un qui se connecte à l’app. Depuis sa page, tu changes son rôle, tu lui ouvres la buvette, tu le relies à sa
            fiche, ou tu le suspends.
          </p>
          <Go to="/admin/comptes">Gérer les comptes</Go>
        </Topic>

        <Topic title="Les cartes de membre">
          <p>
            Chaque compte a sa carte. Elle devient valide quand tu coches « Inscrit » sur son compte, et elle est à renouveler chaque 1er juillet.
          </p>
          <p>Pour contrôler une carte, scanne son QR code avec l’appareil photo. Tu dois être connecté dans le navigateur qui s’ouvre.</p>
          <Go to="/admin/comptes?carte=a-valider">Cartes à valider</Go>
        </Topic>

        <Topic title="Les compos et les coachs">
          <p>
            Donne le rôle « Coach » à une personne depuis son compte, puis coche ses équipes. Elle prépare alors leurs compos et les partage en image. Toi,
            tu vois celles de toutes les équipes.
          </p>
          <Go to="/compo">Ouvrir les compos</Go>
        </Topic>

        <Topic title="La buvette">
          <p>Donne l’accès « Buvette » aux bénévoles, depuis leur compte. Les produits et les prix sont les mêmes sur tous les téléphones. La caisse marche sans réseau, calcule la monnaie à rendre et fait le bilan de la journée, exportable vers Excel.</p>
          <p>
            Plusieurs téléphones peuvent encaisser en même temps : <strong>le bilan réunit toutes les ventes</strong>, dès que chacun retrouve du
            réseau.
          </p>
          <Go to="/buvette">Ouvrir la caisse</Go>
          <Go to="/buvette/bilan">Voir le bilan</Go>
        </Topic>

        <Topic title="Choisir la suite de l’app">
          <p>
            Le vestiaire des idées montre ce que l’app pourrait faire ensuite. Garde les idées qui te plaisent, range-les par ordre d’importance,
            puis envoie ton onze.
          </p>
          <Go to="/vestiaire">Entrer dans le vestiaire</Go>
        </Topic>

        <Topic title="Qui peut faire quoi ?">
          <dl className={styles.roles}>
            <div>
              <dt>Président</dt>
              <dd>Tout, y compris nommer des dirigeants et changer le logo et les couleurs.</dd>
            </div>
            <div>
              <dt>Dirigeant</dt>
              <dd>Les matchs, les équipes, les compos et les cartes. Il invite et nomme supporters, joueurs et coachs.</dd>
            </div>
            <div>
              <dt>Coach</dt>
              <dd>L’effectif et les compos des équipes qu’on lui confie.</dd>
            </div>
            <div>
              <dt>Joueur, supporter</dt>
              <dd>Les matchs, les classements et leur carte.</dd>
            </div>
          </dl>
          <p>Sans compte, on voit déjà les matchs et les classements.</p>
        </Topic>

        {isPresident && (
          <Topic title="Le logo et les couleurs du club">
            <p>Change le logo, l’app te propose des couleurs assorties. Tout le monde voit le résultat à l’ouverture suivante.</p>
            <Go to="/reglages">Réglages du club</Go>
          </Topic>
        )}

        <Topic title="Quelqu’un n’arrive pas à se connecter">
          <ul className={styles.tips}>
            <li>Le code n’arrive pas ? Il est souvent dans les courriers indésirables.</li>
            <li>Il faut utiliser la même adresse à chaque fois, sinon l’app crée un autre compte.</li>
            <li>Pour éviter les codes, on peut choisir un mot de passe dans « Mon compte ».</li>
            <li>Sur iPhone, l’app installée demande de se reconnecter une fois.</li>
          </ul>
        </Topic>
      </section>
    </Page>
  )
}
