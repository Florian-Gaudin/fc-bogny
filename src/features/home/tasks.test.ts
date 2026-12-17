import type { Account } from '../accounts/logic'
import type { MatchWithTeam } from '../matches/api'
import type { Member } from '../members/logic'
import type { News } from '../news/logic'
import { buildTasks, type TaskInput } from './tasks'

const now = new Date('2026-12-17T12:00:00Z')
const base: TaskInput = { now, isStaff: false, isCoach: false, hasBuvette: false, accounts: [], members: [], past: [], upcoming: [], news: [], lineupTeamIds: [], myTeamIds: [], card: null }
const match = (over: Partial<MatchWithTeam>) => ({ id: 1, status: 'prevu', is_home: true, opponent: 'Revin', kickoff_at: '2026-12-19T14:00:00Z', team: { id: 5, name: 'U13 A' }, ...over }) as MatchWithTeam
const member = (over: Partial<Member>) => ({ id: 'm', active: true, kind: 'joueur', birthYear: 2014, phone: null, guardians: [], photoConsent: null, teams: [{ id: 5, name: 'U13 A' }], ...over }) as Member
const ids = (i: Partial<TaskInput>) => buildTasks({ ...base, ...i }).map((t) => t.id)

describe('à toi de jouer', () => {
  it('donne au dirigeant ce qui reste à traiter, avec le nombre', () => {
    const tasks = buildTasks({
      ...base,
      isStaff: true,
      accounts: [{ id: 'a', valid_season: null, disabled_at: null, email: 'a@b.fr', first_name: 'Léo', last_name: 'Petit' } as Account, { id: 'b', valid_season: '2026-2027', disabled_at: null } as Account],
      members: [member({}), member({ photoConsent: true, guardians: [{ name: 'A', phone: '06', email: null }] })],
      past: [match({ kickoff_at: '2026-07-25T14:00:00Z' }), match({ status: 'joue', kickoff_at: '2026-12-12T14:00:00Z' })],
      news: [{ status: 'brouillon', title: 'Tournoi', isExample: false, publishedAt: null } as News],
    })
    expect(tasks.map((t) => [t.id, t.count])).toEqual([['cartes', 1], ['scores', 1], ['parents', 1], ['photos', 1], ['actus', 1]])
    expect(tasks[0]!.detail).toBe('Léo Petit')
    expect(tasks[3]!.detail).toBe('Surtout en U13 A')
  })

  it('rappelle au coach la compo de la semaine, sauf si elle est faite', () => {
    const coach = { isCoach: true, myTeamIds: [5], upcoming: [match({})] }
    expect(ids(coach)).toContain('compo')
    expect(ids({ ...coach, lineupTeamIds: [5] })).not.toContain('compo')
    expect(ids({ ...coach, myTeamIds: [9] })).not.toContain('compo')
  })

  it('prévient la buvette avant un match à domicile', () => {
    expect(ids({ hasBuvette: true, upcoming: [match({})] })).toEqual(['buvette'])
    expect(ids({ hasBuvette: true, upcoming: [match({ is_home: false })] })).toEqual([])
    expect(ids({ hasBuvette: true, upcoming: [match({ kickoff_at: '2027-01-24T14:00:00Z' })] })).toEqual([])
  })

  it('aide le membre à finir sa carte, puis le laisse tranquille', () => {
    expect(ids({ card: { valid: false, hasPhoto: false } })).toEqual(['ma-carte', 'ma-photo'])
    expect(ids({ card: { valid: true, hasPhoto: true } })).toEqual([])
    expect(ids({})).toEqual([])
  })
})
