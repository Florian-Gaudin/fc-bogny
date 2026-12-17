import { Navigate, createHashRouter } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { AccountPage } from './features/auth/AccountPage'
import { RequireAuth } from './features/auth/guards'
import { InvitationPage } from './features/auth/InvitationPage'
import { LoginPage } from './features/auth/LoginPage'
import { CardPage } from './features/card/CardPage'
import { HomePage } from './features/home/HomePage'
import { BuvetteGate } from './features/buvette/BuvetteGate'
import { CashierPage } from './features/buvette/CashierPage'
import { ProductsPage } from './features/buvette/ProductsPage'
import { ReportPage } from './features/buvette/ReportPage'
import { InstallPage } from './features/install/InstallPage'
import { BoardPage, ClubBoardPage } from './features/tactics/BoardPage'
import { LineupsPage } from './features/tactics/LineupsPage'
import { SquadPage } from './features/tactics/SquadPage'
import { CalendarSubscribePage } from './features/matches/CalendarSubscribePage'
import { MatchesPage } from './features/matches/MatchesPage'
import { MorePage } from './pages/MorePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { openSharedLink } from './features/news/link'
import { NewsArticlePage, NewsListPage } from './features/news/NewsPages'
import { StandingsPage } from './features/standings/StandingsPage'

// Lien d'actu reçu par un réseau social (« ?actu=… ») : traduit avant que le routeur lise l'adresse
openSharedLink()

export const router = createHashRouter([
  {
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'plus', element: <MorePage /> },
      { path: 'calendrier', element: <CalendarSubscribePage /> },
      { path: 'classements', element: <StandingsPage /> },
      { path: 'matchs', element: <MatchesPage /> },
      { path: 'installer', element: <InstallPage /> },

      // Buvette : réservée à ceux qui y ont accès ; marche aussi sans réseau
      { path: 'buvette', element: <BuvetteGate><CashierPage /></BuvetteGate> },
      { path: 'buvette/bilan', element: <BuvetteGate><ReportPage /></BuvetteGate> },
      { path: 'buvette/produits', element: <ProductsPage /> },

      // Tableau tactique : sur l'appareil, sans compte ni réseau
      { path: 'compo', element: <LineupsPage /> },
      { path: 'compo/effectif/:id', element: <SquadPage /> },
      { path: 'compo/club/:id', element: <ClubBoardPage /> },
      { path: 'compo/:id', element: <BoardPage /> },
      { path: 'installer/affiche', lazy: () => import('./features/install/PosterPage') },

      // Comptes
      { path: 'connexion', element: <LoginPage /> },
      {
        path: 'compte',
        element: (
          <RequireAuth>
            <AccountPage />
          </RequireAuth>
        ),
      },
      { path: 'invitation/:token', element: <InvitationPage /> },

      // Administration (chargée à la demande : les visiteurs ne la téléchargent pas)
      { path: 'admin', lazy: () => import('./features/admin/AdminHome') },
      { path: 'admin/matchs', lazy: () => import('./features/admin/MatchesAdminPage') },
      { path: 'admin/matchs/nouveau', lazy: () => import('./features/admin/MatchFormPage') },
      { path: 'admin/matchs/import', lazy: () => import('./features/admin/MatchImportPage') },
      { path: 'admin/fff', lazy: () => import('./features/fff/FffSyncPage') },
      { path: 'admin/matchs/:id', lazy: () => import('./features/admin/MatchFormPage') },
      { path: 'admin/equipes', lazy: () => import('./features/admin/TeamsPage') },
      { path: 'admin/comptes', lazy: () => import('./features/accounts/AccountsPage') },
      { path: 'admin/comptes/:id', lazy: () => import('./features/accounts/AccountDetailPage') },
      { path: 'admin/invitations', lazy: () => import('./features/admin/InvitationsPage') },
      { path: 'admin/membres', element: <Navigate to="/admin/comptes" replace /> },

      // Actualités
      { path: 'actus', element: <NewsListPage /> },
      { path: 'actus/:id', element: <NewsArticlePage /> },
      { path: 'admin/actus', lazy: () => import('./features/news/NewsAdminPage') },
      { path: 'admin/actus/:id', lazy: () => import('./features/news/NewsEditorPage') },
      { path: 'admin/actus/:id/reseaux', lazy: () => import('./features/news/SocialPage') },

      // Effectifs : dirigeants et coachs
      { path: 'effectifs', lazy: () => import('./features/members/MembersPage') },
      { path: 'effectifs/import', lazy: () => import('./features/members/ImportPage') },
      { path: 'effectifs/:id', lazy: () => import('./features/members/MemberPage') },

      // Carte de membre : affichée aussi sans réseau ; vérification réservée aux dirigeants
      { path: 'carte', element: <CardPage /> },
      { path: 'verifier/:token', lazy: () => import('./features/card/VerifyPage') },

      { path: 'vestiaire', lazy: () => import('./features/gift/GiftPage') },
      { path: 'visite', lazy: () => import('./features/tour/TourPage') },
      { path: 'guide', lazy: () => import('./features/guide/GuidePage') },
      { path: 'reglages', lazy: () => import('./features/club/SettingsPage') },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
