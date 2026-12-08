import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { NextMatchCard } from './NextMatchCard'
import type { MatchWithTeam } from '../matches/api'

const useNextMatch = vi.fn()
vi.mock('../matches/api', () => ({ useNextMatch: () => useNextMatch() }))
vi.mock('../../lib/supabase', () => ({ supabase: null }))

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

const match: MatchWithTeam = {
  id: 1,
  team_id: 1,
  team: { id: 1, name: 'Seniors A' },
  season: '2026-2027',
  competition: 'R1 Grand-Est',
  opponent: 'Revin',
  is_home: true,
  meeting_at: '2026-12-12T13:45:00+01:00',
  kickoff_at: '2026-12-12T15:00:00+01:00',
  venue_name: 'Stade Pierre Malicet',
  venue_address: 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
  status: 'prevu',
  score_for: null,
  score_against: null,
  scorers: null,
  created_by: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
}

describe('NextMatchCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T15:00:00+01:00'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('affiche le match à domicile avec le club en premier', () => {
    useNextMatch.mockReturnValue({ data: match, isPending: false, isError: false })
    render(<NextMatchCard />, { wrapper })

    expect(screen.getByText(/^FC Bogny/).parentElement?.textContent).toBe('FC Bogny – Revin')
    expect(screen.getByText('Domicile')).toBeInTheDocument()
    expect(screen.getByText('Dans 4 jours')).toBeInTheDocument()
    expect(screen.getByText('Stade Pierre Malicet, 08120 Bogny-sur-Meuse')).toBeInTheDocument()
    expect(screen.getByText(/Coup d’envoi 15 h 00 · rendez-vous 13 h 45/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Waze/ })).toHaveAttribute(
      'href',
      expect.stringContaining('Stade%20Pierre%20Malicet'),
    )
  })

  it('inverse l’ordre à l’extérieur', () => {
    useNextMatch.mockReturnValue({ data: { ...match, is_home: false }, isPending: false, isError: false })
    render(<NextMatchCard />, { wrapper })
    const teams = screen.getByText(/^Revin/).parentElement
    expect(teams?.textContent).toBe('Revin – FC Bogny')
    expect(screen.getByText('Extérieur')).toBeInTheDocument()
  })

  it('affiche un message clair quand aucun match n’est prévu', () => {
    useNextMatch.mockReturnValue({ data: null, isPending: false, isError: false })
    render(<NextMatchCard />, { wrapper })
    expect(screen.getByText('Aucun match programmé pour le moment.')).toBeInTheDocument()
  })

  it('propose de réessayer en cas d’erreur', () => {
    useNextMatch.mockReturnValue({ data: undefined, isPending: false, isError: true, error: new TypeError('Failed to fetch'), refetch: vi.fn() })
    render(<NextMatchCard />, { wrapper })
    expect(screen.getByRole('alert')).toHaveTextContent(/serveur ne répond pas/)
    expect(screen.getByRole('button', { name: /Réessayer/ })).toBeInTheDocument()
  })
})
