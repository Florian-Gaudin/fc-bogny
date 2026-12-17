import { afterEach, expect, it } from 'vitest'
import { newsLink, openSharedLink, sharedPath } from './link'

const ID = '766a87ef-bd4b-49ae-955b-1861084126d0'

afterEach(() => window.history.replaceState(null, '', '/'))

it('donne un lien sans dièse, que Facebook garde en entier', () => {
  expect(newsLink(ID)).toContain(`?actu=${ID}`)
  expect(newsLink(ID)).not.toContain('#')
})

it('retrouve l’actu, même avec le suivi ajouté par Facebook', () => {
  expect(sharedPath(`?actu=${ID}&fbclid=abc`)).toBe(`/actus/${ID}`)
  expect(sharedPath('?actu=../admin')).toBeNull()
  expect(sharedPath('?code=123')).toBeNull()
})

it('ouvre la page de l’actu et nettoie l’adresse', () => {
  window.history.replaceState(null, '', `/?actu=${ID}&fbclid=abc`)
  openSharedLink()
  expect(window.location.hash).toBe(`#/actus/${ID}`)
  expect(window.location.search).toBe('')
})
