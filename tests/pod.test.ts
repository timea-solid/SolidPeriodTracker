import test from 'node:test'
import assert from 'node:assert/strict'
import * as rdf from 'rdflib'
import type { TrackerStore } from '../src/account/pod.ts'
import type { Session, SessionEvent } from '../src/account/session.ts'

const webId = 'https://example.test/profile/card#me'
const pod = 'https://example.test/'

function fixture (containers: string[]) {
  const graph = rdf.graph()
  const loaded: string[] = []
  const store: TrackerStore = {
    any: graph.any.bind(graph),
    each: graph.each.bind(graph),
    fetcher: {
      load (url: string) {
        loaded.push(url)
        if (url === webId) {
          graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(webId.split('#')[0]))
        } else if (url === pod) {
          for (const container of containers) {
            graph.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(container), rdf.sym(pod))
          }
        } else {
          return Promise.reject(new Error('Unexpected request'))
        }
        return Promise.resolve()
      }
    }
  }
  return { store, graph, loaded }
}

await test('Pod discovery detects the existing periodTracker container without writes', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.ts')
  const { store, loaded } = fixture([`${pod}periodTracker/`])
  assert.equal(await hasTrackerContainer(store, webId), true)
  assert.deepEqual(loaded, [webId, pod])
})

await test('Pod discovery distinguishes a missing container from inaccessible storage', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.ts')
  const { store } = fixture([])
  assert.equal(await hasTrackerContainer(store, webId), false)

  const { store: inaccessible } = fixture([])
  inaccessible.fetcher = { load () { return Promise.reject(new Error('Access denied')) } }
  await assert.rejects(hasTrackerContainer(inaccessible, webId), /Access denied/)

  const { store: noStorage } = fixture([])
  noStorage.fetcher = { async load () {} }
  await assert.rejects(hasTrackerContainer(noStorage, webId), /storage/)
})

await test('Pod discovery ignores claims from unrelated RDF documents', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.ts')
  const { store, graph } = fixture([])
  const unrelated = rdf.sym('https://unrelated.example.test/data')
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym('https://other.example.test/'), unrelated)
  graph.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}periodTracker/`), unrelated)
  assert.equal(await hasTrackerContainer(store, webId), false)
})

await test('Pod access errors are visible and do not trigger registration', async () => {
  const { observePod } = await import('../src/account/pod.ts')
  const { store } = fixture([])
  store.fetcher = { load () { return Promise.reject(new Error('Access denied')) } }
  const session = { isActive: true, webId, events: { on () {} } }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let navigated = false
  await observePod(session, store, status, error, () => { navigated = true })()
  assert.equal(navigated, false)
  assert.match(error.textContent, /Unable to check your storage/)
})

await test('a missing tracker container opens registration', async () => {
  const { observePod } = await import('../src/account/pod.ts')
  const { store } = fixture([])
  const session = { isActive: true, webId, events: { on () {} } }
  let navigated = false
  await observePod(session, store, { textContent: '' }, { textContent: '' }, () => { navigated = true })()
  assert.equal(navigated, true)
})

await test('an in-flight Pod check cannot redirect after logout', async () => {
  const { observePod } = await import('../src/account/pod.ts')
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: true, webId, events: { on (event, handler) { handlers[event] = handler } } }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let navigated = false
  const pending = observePod(session, store, status, error, () => { navigated = true })()
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  await pending
  assert.equal(navigated, false)
})

await test('unexpected errors from event-driven checks are reported', async (context) => {
  const { observePod } = await import('../src/account/pod.ts')
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { events: { on (event, handler) { handlers[event] = handler } } }
  const status = {
    get textContent (): string { return '' },
    set textContent (_value: string | null) { throw new Error('test failure') }
  }
  const error = { textContent: '' }
  const log = context.mock.method(console, 'error', () => {})

  observePod(session, store, status, error, () => {})
  assert.ok(handlers.logout)
  handlers.logout()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.match(error.textContent, /Unable to check your storage/)
  assert.equal(log.mock.callCount(), 1)
})
