import { createHashRouter } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { HomePage } from './features/home/HomePage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { MorePage } from './pages/MorePage'
import { NotFoundPage } from './pages/NotFoundPage'

export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'plus', element: <MorePage /> },
      // Modules à venir (étapes 2 bis à 6)
      { path: 'compo/*', element: <ComingSoonPage /> },
      { path: 'buvette/*', element: <ComingSoonPage /> },
      { path: 'carte/*', element: <ComingSoonPage /> },
      { path: 'installer/*', element: <ComingSoonPage /> },
      { path: 'reglages/*', element: <ComingSoonPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
