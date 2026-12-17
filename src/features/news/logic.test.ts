import type { MatchWithTeam } from '../matches/api'
import { excerpt, newsState, parseBody, parseInline, resultDraft, socialText, sortNews, type News } from './logic'

const now = new Date('2026-12-17T12:00:00Z')
const news = (over: Partial<News>): News => ({
  id: 'x', title: 'Loto du club', category: 'evenement', body: '', coverPath: null, coverAlt: null, photos: [], eventAt: null, eventPlace: null,
  status: 'publie', publishedAt: '2026-12-10T10:00:00Z', pinned: false, imageConsent: true, isExample: false, ...over,
})

describe('actualités', () => {
  it('distingue exemple, brouillon, programmée et publiée', () => {
    expect(newsState(news({}), now)).toBe('publiee')
    expect(newsState(news({ publishedAt: '2026-12-20T10:00:00Z' }), now)).toBe('programmee')
    expect(newsState(news({ status: 'brouillon' }), now)).toBe('brouillon')
    expect(newsState(news({ isExample: true }), now)).toBe('exemple')
  })

  it('met en tête les actus épinglées, sauf un événement passé', () => {
    const list = [
      news({ id: 'a' }),
      news({ id: 'b', pinned: true, publishedAt: '2026-11-01T10:00:00Z', eventAt: '2027-02-06T18:30:00Z' }),
      news({ id: 'c', pinned: true, publishedAt: '2026-10-01T10:00:00Z', eventAt: '2026-11-06T18:30:00Z' }),
    ]
    expect(sortNews(list, now).map((n) => n.id)).toEqual(['b', 'a', 'c'])
  })

  it('lit paragraphes, listes, gras et liens', () => {
    expect(parseBody('Bonjour\nà tous\n\n**Lots :**\n- une TV\n- un jambon\nMerci')).toEqual([
      { type: 'p', text: 'Bonjour\nà tous' },
      { type: 'p', text: '**Lots :**' },
      { type: 'ul', items: ['une TV', 'un jambon'] },
      { type: 'p', text: 'Merci' },
    ])
    expect(parseInline('Voir **ici** : https://exemple.fr/a.')).toEqual([
      { kind: 'text', text: 'Voir ' },
      { kind: 'bold', text: 'ici' },
      { kind: 'text', text: ' : ' },
      { kind: 'link', text: 'https://exemple.fr/a' },
      { kind: 'text', text: '.' },
    ])
  })

  it('résume sans couper un mot', () => {
    expect(excerpt('**Super** soirée au club-house', 20)).toBe('Super soirée au…')
    expect(excerpt('- un\n- deux')).toBe('un deux')
  })

  it('prépare le texte des réseaux sociaux', () => {
    const text = socialText(news({ body: '**Venez** nombreux', eventAt: '2027-02-06T18:30:00Z', eventPlace: 'Salle des fêtes' }), 'FC Bogny', 'https://exemple.fr')
    expect(text).toContain('LOTO DU CLUB')
    expect(text).toContain('📅 Samedi 6 février à 19 h 30 · Salle des fêtes')
    expect(text).toContain('Venez nombreux')
    expect(text).toContain('#FcBogny #Ardennes #Sortir')
  })

  it('prépare une actu à partir d’un résultat', () => {
    const m = { kickoff_at: '2026-12-12T13:00:00Z', is_home: true, opponent: 'Vallee de la Suippe', score_for: 5, score_against: 3, competition: 'U15 Régional 2 · J13', team: { id: 1, name: 'U15 A' } } as MatchWithTeam
    expect(resultDraft(m, 'FC Bogny')).toMatchObject({ title: 'Les U15 A s’imposent 5–3 contre Vallee de la Suippe', category: 'jeunes' })
    expect(resultDraft({ ...m, score_for: 1 }, 'FC Bogny').title).toBe('Les U15 A s’inclinent 1–3 contre Vallee de la Suippe')
  })
})
