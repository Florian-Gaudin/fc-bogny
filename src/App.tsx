import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { AuthProvider } from './features/auth/AuthProvider'
import { ClubTheme } from './features/club/ClubTheme'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: true,
      // Garde les données affichées si le réseau tombe (bord du terrain)
      networkMode: 'offlineFirst',
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ClubTheme />
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  )
}
