import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { UpcomingMatches } from './UpcomingMatches'
import { sampleMatch } from '../../test/fixtures'

const useUpcomingMatches = vi.fn()
vi.mock('../matches/api', () => ({ useUpcomingMatches: () => useUpcomingMatches() }))
vi.mock('../../lib/supabase', () => ({ supabase: null }))

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

const ok = (data: unknown) => ({ data, isPending: false, isError: false })
const second = { ...sampleMatch, id: 13, opponent: 'OFC Charleville B', is_home: false, kickoff_at: '2026-12-19T14:00:00Z' }

describe('UpcomingMatches', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T15:00:00+01:00'))
    Element.prototype.scrollTo = vi.fn()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('affiche un seul match au singulier, sans carrousel', () => {
    useUpcomingMatches.mockReturnValue(ok([sampleMatch]))
    render(<UpcomingMatches />, { wrapper })

    expect(screen.getByRole('heading', { name: 'Prochain match' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Match suivant' })).not.toBeInTheDocument()
    const article = screen.getByRole('heading', { name: 'Prochain match' }).closest('section')!
    // À domicile : le club à gauche, l'adversaire à droite
    expect([...article.querySelectorAll('[class*="team"]')].map((e) => e.textContent)).toEqual(['FC Bogny', 'US Revin'])
    expect(screen.getByText('Dans 4 jours')).toBeInTheDocument()
    expect(screen.getByLabelText('Coup d’envoi 15 h 00')).toHaveTextContent('15:00')
    expect(screen.getByText('RDV 13 h 45')).toBeInTheDocument()
    expect(screen.getByText('Stade Pierre Malicet, 08120 Bogny-sur-Meuse')).toBeInTheDocument()
    expect(screen.getByText(/à domicile/)).toBeInTheDocument()
    // Pas d'écusson connu pour l'adversaire : ses initiales
    expect(screen.getByText('R')).toBeInTheDocument()
  })

  it('passe au pluriel et propose de faire défiler quand plusieurs matchs sont prévus', async () => {
    useUpcomingMatches.mockReturnValue(ok([sampleMatch, second]))
    render(<UpcomingMatches />, { wrapper })

    expect(screen.getByRole('heading', { name: 'Prochains matchs' })).toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Match précédent' })).toBeDisabled()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    const slide2 = screen.getAllByRole('article')[1]!
    expect([...slide2.querySelectorAll('[class*="team"]')].map((e) => e.textContent)).toEqual(['OFC Charleville B', 'FC Bogny'])

    await userEvent.click(screen.getByRole('button', { name: 'Match suivant' }))
    expect(Element.prototype.scrollTo).toHaveBeenCalled()
  })

  it('propose Google Agenda et le fichier pour iPhone / Outlook', async () => {
    useUpcomingMatches.mockReturnValue(ok([sampleMatch]))
    render(<UpcomingMatches />, { wrapper })

    const toggle = screen.getByRole('button', { name: /Ajouter à mon agenda/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Google Agenda' })).toHaveAttribute(
      'href',
      expect.stringContaining('calendar.google.com'),
    )
    expect(screen.getByRole('button', { name: 'iPhone / Outlook' })).toBeInTheDocument()
  })

  it('affiche un message clair quand aucun match n’est prévu', () => {
    useUpcomingMatches.mockReturnValue(ok([]))
    render(<UpcomingMatches />, { wrapper })
    expect(screen.getByText('Aucun match programmé pour le moment.')).toBeInTheDocument()
  })

  it('propose de réessayer en cas d’erreur', () => {
    useUpcomingMatches.mockReturnValue({ data: undefined, isPending: false, isError: true, error: new TypeError('Failed to fetch'), refetch: vi.fn() })
    render(<UpcomingMatches />, { wrapper })
    expect(screen.getByRole('alert')).toHaveTextContent(/serveur ne répond pas/)
    expect(screen.getByRole('button', { name: /Réessayer/ })).toBeInTheDocument()
  })
})
