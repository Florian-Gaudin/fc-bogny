import { createHashRouter } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { AccountPage } from './features/auth/AccountPage'
import { RequireAuth } from './features/auth/guards'
import { InvitationPage } from './features/auth/InvitationPage'
import { LoginPage } from './features/auth/LoginPage'
import { CardPage } from './features/card/CardPage'
import { HomePage } from './features/home/HomePage'
import { CashierPage } from './features/buvette/CashierPage'
import { ProductsPage } from './features/buvette/ProductsPage'
import { ReportPage } from './features/buvette/ReportPage'
import { InstallPage } from './features/install/InstallPage'
import { BoardPage, ClubBoardPage } from './features/tactics/BoardPage'
import { LineupsPage } from './features/tactics/LineupsPage'
import { ClubSquadPage, SquadPage } from './features/tactics/SquadPage'
import { CalendarSubscribePage } from './features/matches/CalendarSubscribePage'
import { MatchesPage } from './features/matches/MatchesPage'
import { MorePage } from './pages/MorePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { StandingsPage } from './features/standings/StandingsPage'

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

      // Buvette : sur l'appareil, sans compte ni réseau
      { path: 'buvette', element: <CashierPage /> },
      { path: 'buvette/bilan', element: <ReportPage /> },
      { path: 'buvette/produits', element: <ProductsPage /> },

      // Tableau tactique : sur l'appareil, sans compte ni réseau
      { path: 'compo', element: <LineupsPage /> },
      { path: 'compo/effectif/:id', element: <SquadPage /> },
      { path: 'compo/club/:id', element: <ClubBoardPage /> },
      { path: 'compo/equipe/:teamId', element: <ClubSquadPage /> },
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
      { path: 'admin/membres', lazy: () => import('./features/admin/MembersPage') },

      // Carte de membre : affichée aussi sans réseau ; vérification réservée aux dirigeants
      { path: 'carte', element: <CardPage /> },
      { path: 'verifier/:token', lazy: () => import('./features/card/VerifyPage') },

      { path: 'guide', lazy: () => import('./features/guide/GuidePage') },
      { path: 'reglages', lazy: () => import('./features/club/SettingsPage') },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
