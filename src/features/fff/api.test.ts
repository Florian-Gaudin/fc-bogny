import { afterEach, describe, expect, it, vi } from 'vitest'
import { FffUnavailableError, fetchFffMatches, limiter } from './api'

const WINDOW = { after: '2026-11-18', before: '2027-02-07' }

function fakeMatch(maNo: number) {
  return { ma_no: maNo, competition: { cp_no: 1, name: 'X' }, home: null, away: null, date: null, time: null }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/ld+json' } })
}

/** Simule l'API : `sizes[cp]` = nombre de matchs de la compétition, servis par pages de 30. */
function mockApi(sizes: Record<number, number | 'down' | 'refus'>) {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      calls.push(input)
      const url = new URL(input)
      const cp = Number(url.searchParams.get('competition.cp_no'))
      const page = Number(url.searchParams.get('page'))
      const size = sizes[cp]
      if (size === 'down') throw new TypeError('Load failed')
      if (size === 'refus') return jsonResponse({}, 403)
      const from = (page - 1) * 30
      const count = Math.max(0, Math.min(30, (size ?? 0) - from))
      return jsonResponse(Array.from({ length: count }, (_, i) => fakeMatch(cp * 10_000 + from + i)))
    }),
  )
  return calls
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('lecture des matchs FFF', () => {
  it('lit toutes les pages de chaque compétition, sans doublon', async () => {
    mockApi({ 1: 75, 2: 30, 3: 0 })
    const { matches, failed } = await fetchFffMatches([1, 2, 3], WINDOW)
    expect(failed).toEqual([])
    expect(matches).toHaveLength(105)
    expect(new Set(matches.map((m) => m.ma_no)).size).toBe(105)
  })

  it('garde les compétitions lues quand une autre ne répond pas', async () => {
    mockApi({ 1: 40, 2: 'refus' })
    const { matches, failed } = await fetchFffMatches([1, 2], WINDOW)
    expect(matches).toHaveLength(40)
    expect(failed).toEqual([2])
  })

  it('signale la FFF indisponible quand rien ne répond', async () => {
    mockApi({ 1: 'refus', 2: 'refus' })
    await expect(fetchFffMatches([1, 2], WINDOW)).rejects.toBeInstanceOf(FffUnavailableError)
  })

  it('réessaie après une coupure réseau passagère', async () => {
    vi.useFakeTimers()
    let first = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        if (first) {
          first = false
          throw new TypeError('Load failed')
        }
        return jsonResponse([fakeMatch(1)])
      }),
    )
    const pending = fetchFffMatches([1], WINDOW)
    await vi.runAllTimersAsync()
    const { matches, failed } = await pending
    expect(failed).toEqual([])
    expect(matches.map((m) => m.ma_no)).toEqual([1])
  })

  it('ne retente pas un refus explicite de la FFF', async () => {
    const calls = mockApi({ 1: 'refus' })
    await expect(fetchFffMatches([1], WINDOW)).rejects.toBeInstanceOf(FffUnavailableError)
    // Une seule série de pages demandée d'avance, aucun nouvel essai
    expect(calls.length).toBeLessThanOrEqual(3)
  })
})

describe('limiter', () => {
  it('ne lance jamais plus de tâches que permis', async () => {
    const run = limiter(2)
    let active = 0
    let peak = 0
    const task = () =>
      run(async () => {
        peak = Math.max(peak, ++active)
        await new Promise((r) => setTimeout(r, 5))
        active--
      })
    await Promise.all(Array.from({ length: 7 }, task))
    expect(peak).toBe(2)
  })
})
