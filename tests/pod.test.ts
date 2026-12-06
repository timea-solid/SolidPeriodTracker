import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as rdf from 'rdflib'
import { observeRegistration } from '../src/account/registration-observer.ts'
import {
  PERIOD_TRACKER_CONTAINER_PATH,
  VOCABULARY_URL,
  VOCABULARY_VERSION
} from '../src/data/SolidPeriodTrackerVocabulary.js'
import { dcterms, owl, schema } from '../src/data/prefixes.js'
import type { TrackerStore } from '../src/shared/solid/pod.ts'
import type { Session, SessionEvent, StatusElement } from '../src/account/session.ts'

const packageManifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
const applicationVersion = packageManifest.version
const applicationIri = 'https://solidperiodtracker.github.io/'
Object.assign(globalThis, { __APP_VERSION__: applicationVersion })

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
          if (containers.length) {
            graph.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}apps/`), rdf.sym(pod))
          }
        } else if (url === `${pod}apps/`) {
          for (const container of containers) {
            graph.add(rdf.sym(url), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(container), rdf.sym(url))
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

function observePodForTest (session: Session, store: TrackerStore, status: StatusElement, error: StatusElement, navigate: () => void) {
  const authenticated = Object.assign(session, { authFetch: () => Promise.resolve(new Response(null, { status: 404 })) })
  return observeRegistration(authenticated, store, status, error, {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    redirectMissingOnLogin: true,
    setContentVisible: () => {},
    setMenuVisible: () => {},
    setRegistered: () => {},
    navigateToRegistration: navigate,
    navigateToPredict: () => {}
  }).check
}

await test('vocabulary constants match the static Turtle resources', () => {
  const vocabulary = fs.readFileSync(new URL('../data/SolidPeriodTrackerVocabulary.ttl', import.meta.url), 'utf8')
  const example = fs.readFileSync(new URL('../data/example-PeriodData.ttl', import.meta.url), 'utf8')

  assert.equal(PERIOD_TRACKER_CONTAINER_PATH, 'apps/PeriodTracker/')
  assert.ok(vocabulary.includes(`<${VOCABULARY_URL}> a owl:Ontology;`))
  assert.ok(vocabulary.includes(`owl:versionInfo "${VOCABULARY_VERSION}"`))
  assert.ok(vocabulary.includes(`app:baseUrl "${VOCABULARY_URL}"`))
  assert.ok(example.includes(`@prefix pt: <${VOCABULARY_URL}#> .`))
})

await test('Pod discovery detects the existing PeriodTracker container without writes', async () => {
  const { hasTrackerContainer } = await import('../src/shared/solid/pod.ts')
  const { store, loaded } = fixture([`${pod}apps/PeriodTracker/`])
  assert.equal(await hasTrackerContainer(store, webId), true)
  assert.deepEqual(loaded, [webId, pod, `${pod}apps/`])
})

await test('Pod discovery ignores legacy container paths', async () => {
  const { hasTrackerContainer } = await import('../src/shared/solid/pod.ts')
  const { store, graph } = fixture([`${pod}apps/periodTracker/`, `${pod}apps/periodtracker/`])
  graph.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}app/`), rdf.sym(pod))
  graph.add(rdf.sym(`${pod}app/`), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}app/periodTracker/`), rdf.sym(`${pod}app/`))
  assert.equal(await hasTrackerContainer(store, webId), false)
})

await test('Pod discovery distinguishes a missing container from inaccessible storage', async () => {
  const { hasTrackerContainer } = await import('../src/shared/solid/pod.ts')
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
  const { hasTrackerContainer } = await import('../src/shared/solid/pod.ts')
  const { store, graph } = fixture([])
  const unrelated = rdf.sym('https://unrelated.example.test/data')
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym('https://other.example.test/'), unrelated)
  graph.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}apps/`), unrelated)
  graph.add(rdf.sym(`${pod}apps/`), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}apps/PeriodTracker/`), unrelated)
  assert.equal(await hasTrackerContainer(store, webId), false)
})

await test('Pod access errors are visible and do not trigger registration', async () => {
  const { store } = fixture([])
  store.fetcher = { load () { return Promise.reject(new Error('Access denied')) } }
  const session = { isActive: true, webId, events: { on () {} } }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let navigated = false
  await observePodForTest(session, store, status, error, () => { navigated = true })()
  assert.equal(navigated, false)
  assert.match(error.textContent, /Unable to check your storage/)
})

await test('an existing session can load Home without a redirect on restore', async () => {
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: true, webId, events: { on (event, handler) { handlers[event] = handler } } }
  let navigated = false
  const check = observePodForTest(session, store, { textContent: '' }, { textContent: '' }, () => { navigated = true })
  await check()
  assert.equal(navigated, false)
  assert.ok(handlers.sessionRestore)
  handlers.sessionRestore()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(navigated, false)
})

await test('a missing tracker container redirects after login', async () => {
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: false, events: { on (event, handler) { handlers[event] = handler } } }
  let navigated = false
  const check = observePodForTest(session, store, { textContent: '' }, { textContent: '' }, () => { navigated = true })
  await check()
  session.isActive = true
  session.webId = webId
  assert.ok(handlers.login)
  handlers.login()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(navigated, true)
})

await test('an authenticated unregistered Predict visit redirects to Get started', async () => {
  const { store } = fixture([])
  const session = {
    isActive: true,
    webId,
    events: { on () {} },
    authFetch: () => Promise.resolve(new Response(null, { status: 404 }))
  }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let contentVisible = true
  let destination = ''
  const { check } = observeRegistration(session, store, status, error, {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    predictPage: true,
    redirectMissingOnLogin: false,
    setContentVisible (visible) { contentVisible = visible },
    setMenuVisible () {},
    setRegistered () {},
    navigateToRegistration () { destination = '/registration/' },
    navigateToPredict () {}
  })

  await check()
  assert.equal(contentVisible, false)
  assert.equal(destination, '/registration/')
})

await test('an authenticated Predict visit stays hidden without redirect when Pod status is unknown', async () => {
  const { store } = fixture([`${pod}apps/PeriodTracker/`])
  const session = {
    isActive: true,
    webId,
    events: { on () {} },
    authFetch: () => Promise.resolve(new Response(null, { status: 403 }))
  }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let contentVisible = true
  let destination = ''
  const { check } = observeRegistration(session, store, status, error, {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    predictPage: true,
    redirectMissingOnLogin: false,
    setContentVisible (visible) { contentVisible = visible },
    setMenuVisible () {},
    setRegistered () {},
    navigateToRegistration () { destination = '/registration/' },
    navigateToPredict () {}
  })

  await check()
  assert.equal(contentVisible, false)
  assert.match(error.textContent, /Unable to check your storage/)
  assert.equal(destination, '')
})

await test('an in-flight Pod check cannot redirect after logout', async () => {
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: false, events: { on (event, handler) { handlers[event] = handler } } }
  const status = { textContent: '' }
  const error = { textContent: '' }
  let navigated = false
  const check = observePodForTest(session, store, status, error, () => { navigated = true })
  await check()
  session.isActive = true
  session.webId = webId
  assert.ok(handlers.login)
  handlers.login()
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(navigated, false)
})

await test('unexpected errors from event-driven checks are reported', async (context) => {
  const { store } = fixture([])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: false, events: { on (event, handler) { handlers[event] = handler } } }
  const status = {
    get textContent (): string { return '' },
    set textContent (_value: string | null) { throw new Error('test failure') }
  }
  const error = { textContent: '' }
  const log = context.mock.method(console, 'error', () => {})

  observePodForTest(session, store, status, error, () => {})
  assert.ok(handlers.logout)
  handlers.logout()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.match(error.textContent, /Unable to check your storage/)
  assert.equal(log.mock.callCount(), 1)
})

await test('registration profile prefers the WebID nickname and lists only its storage', async () => {
  const { loadWebIdProfile } = await import('../src/shared/solid/webid.ts')
  const { store, graph } = fixture([])
  const profile = rdf.sym(webId.split('#')[0])
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/2006/vcard/ns#fn'), rdf.literal('Example Name'), profile)
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/2006/vcard/ns#nickname'), rdf.literal('Example'), profile)
  const result = await loadWebIdProfile(store, webId)
  assert.equal(result.name, 'Example')
  assert.deepEqual(result.storages, [pod])
})

await test('registration uses authenticated conditional writes and reads back RDF metadata', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  const resources = new Map<string, string>([
    [pod, ''],
    [`${pod}app/`, 'legacy container'],
    [`${pod}app/periodTracker/`, 'legacy tracker data']
  ])
  const trackerContainer = new URL(PERIOD_TRACKER_CONTAINER_PATH, pod).href
  const appContainer = new URL('../', trackerContainer).href
  const calls: Array<{ url: string; method: string }> = []
  const fetch = (input: string, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? 'GET'
    calls.push({ url: input, method })
    if (method === 'GET') return Promise.resolve(resources.has(input) ? new Response(resources.get(input), { status: 200 }) : new Response(null, { status: 404 }))
    assert.equal(method, 'PUT')
    assert.equal(new Headers(init?.headers).get('if-none-match'), '*')
    if (resources.has(input)) return Promise.resolve(new Response(null, { status: 412 }))
    const body = init?.body
    assert.ok(typeof body === 'string')
    resources.set(input, body)
    return Promise.resolve(new Response(null, { status: 201 }))
  }
  assert.equal(await registerPod(pod, fetch, () => {}, new Date('2026-12-06T14:00:00.000Z')), 'created')
  assert.ok(resources.has(appContainer))
  assert.ok(resources.has(trackerContainer))
  const metadataPath = new URL('registration.ttl', trackerContainer).href
  assert.deepEqual([...resources.keys()].filter((url) => url.endsWith('.ttl')), [metadataPath])
  const metadata = resources.get(metadataPath)
  assert.ok(metadata)
  const metadataGraph = rdf.graph()
  rdf.parse(metadata, metadataGraph, metadataPath, 'text/turtle')
  const marker = rdf.sym(metadataPath)
  const application = rdf.sym(applicationIri)
  assert.equal(metadataGraph.any(marker, rdf.sym(dcterms + 'created'))?.value, '2026-12-06T14:00:00.000Z')
  assert.equal(metadataGraph.any(marker, rdf.sym(dcterms + 'conformsTo')), null)
  assert.equal(metadataGraph.any(marker, rdf.sym(owl + 'versionInfo')), null)
  assert.equal(metadataGraph.any(application, rdf.sym(dcterms + 'conformsTo'))?.value, VOCABULARY_URL)
  assert.equal(metadataGraph.any(application, rdf.sym(owl + 'versionInfo'))?.value, VOCABULARY_VERSION)
  assert.equal(metadataGraph.any(application, rdf.sym(schema + 'softwareVersion'))?.value, applicationVersion)
  assert.equal(resources.get(`${pod}app/periodTracker/`), 'legacy tracker data')
  assert.ok(calls.every(({ url }) => !url.startsWith(`${pod}app/`)))
  const vocabulary = fs.readFileSync(new URL('../data/SolidPeriodTrackerVocabulary.ttl', import.meta.url), 'utf8')
  assert.match(vocabulary, /owl:versionInfo "1\.0\.0"/)
  assert.ok(calls.some(({ url, method }) => url === metadataPath && method === 'GET'))
  resources.set(`${pod}apps/periodtracker/`, 'lowercase tracker data')
  const snapshot = new Map(resources)
  const callsBeforeRetry = calls.length
  assert.equal(await registerPod(pod, fetch, () => {}, new Date('2026-12-07T14:00:00.000Z')), 'existing')
  assert.ok(calls.slice(callsBeforeRetry).every(({ url, method }) => method !== 'PUT' || !url.endsWith('/')))
  assert.ok(calls.every(({ url }) => !url.startsWith(`${pod}apps/periodtracker/`)))
  for (const [url, contents] of snapshot) assert.equal(resources.get(url), contents)
  assert.equal(resources.size, snapshot.size)
})

await test('registration marker discovery distinguishes missing and inaccessible files', async () => {
  const { hasTrackerRegistration } = await import('../src/shared/solid/pod.ts')
  const { store } = fixture([`${pod}apps/PeriodTracker/`])
  let marker = ''
  const found = await hasTrackerRegistration(store, webId, (url) => {
    marker = url
    return Promise.resolve(new Response('existing registration', { status: 200 }))
  })
  assert.equal(found, true)
  assert.equal(marker, `${pod}apps/PeriodTracker/registration.ttl`)
  assert.equal(await hasTrackerRegistration(store, webId, () => Promise.resolve(new Response(null, { status: 404 }))), false)
  await assert.rejects(hasTrackerRegistration(store, webId, () => Promise.resolve(new Response(null, { status: 403 }))), /403/)
})

await test('registration marker discovery checks each advertised storage', async () => {
  const { hasTrackerRegistration } = await import('../src/shared/solid/pod.ts')
  const { store, graph } = fixture([`${pod}apps/PeriodTracker/`])
  const second = 'https://second.example.test/'
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(webId.split('#')[0]))
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(second), rdf.sym(webId.split('#')[0]))
  const load = store.fetcher.load.bind(store.fetcher)
  store.fetcher.load = async (url) => {
    if (url === second) {
      graph.add(rdf.sym(second), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${second}apps/`), rdf.sym(second))
    } else if (url === `${second}apps/`) {
      graph.add(rdf.sym(url), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${url}PeriodTracker/`), rdf.sym(url))
    } else await load(url)
  }
  const checked: string[] = []
  assert.equal(await hasTrackerRegistration(store, webId, (url) => {
    checked.push(url)
    return Promise.resolve(new Response(null, { status: url.startsWith(second) ? 200 : 404 }))
  }), true)
  assert.deepEqual(checked, [`${pod}apps/PeriodTracker/registration.ttl`, `${second}apps/PeriodTracker/registration.ttl`])
})

await test('registration does not accept an unreadable concurrently created marker', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  await assert.rejects(registerPod(pod, (url, init) => {
    if (init?.method === 'PUT') return Promise.resolve(new Response(null, { status: 412 }))
    return Promise.resolve(new Response(null, { status: url.endsWith('registration.ttl') ? 403 : 200 }))
  }, () => {}), /HTTP 403/)
})

await test('registration observer redirects on login or Get started without exposing stale content', async () => {
  const { observeRegistration } = await import('../src/account/registration-observer.ts')
  const { store } = fixture([`${pod}apps/PeriodTracker/`])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let resolveFetch: ((response: Response) => void) | undefined
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => new Promise<Response>((resolve) => { resolveFetch = resolve })
  }
  const visible: boolean[] = []
  const destinations: string[] = []
  const error = { textContent: '' }
  const check = observeRegistration(session, store, { textContent: '' }, error, {
    registrationPage: true,
    homePage: false,
    protectedPage: false,
    redirectMissingOnLogin: false,
    setContentVisible: (value) => { visible.push(value) },
    setMenuVisible: () => {},
    setRegistered: () => {},
    navigateToRegistration: () => { destinations.push('/registration/') },
    navigateToPredict: () => { destinations.push('/calendar/') }
  }).check
  const pending = check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.deepEqual(visible, [false])
  assert.ok(resolveFetch)
  resolveFetch(new Response('registration', { status: 200 }))
  await pending
  assert.deepEqual(destinations, ['/calendar/'])
  assert.deepEqual(visible, [false])

  destinations.length = 0
  assert.ok(handlers.sessionRestore)
  handlers.sessionRestore()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.ok(resolveFetch)
  resolveFetch(new Response('registration', { status: 200 }))
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.deepEqual(destinations, ['/calendar/'])
  destinations.length = 0
  const pendingMissing = check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 404 }))
  await pendingMissing
  assert.deepEqual(destinations, [])
  assert.equal(visible.at(-1), true)

  const pendingError = check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 403 }))
  await pendingError
  assert.deepEqual(destinations, [])
  assert.equal(visible.at(-1), false)
  assert.match(error.textContent, /Unable to check your storage/)

  const pendingIdentity = check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  session.webId = 'https://other.example.test/profile#me'
  assert.ok(resolveFetch)
  resolveFetch(new Response('registration', { status: 200 }))
  await pendingIdentity
  assert.deepEqual(destinations, [])
  session.webId = webId

  const pendingLogout = check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  assert.ok(resolveFetch)
  resolveFetch(new Response('registration', { status: 200 }))
  await pendingLogout
  assert.deepEqual(destinations, [])
  assert.equal(visible.at(-1), true)
  assert.equal(error.textContent, '')
})

await test('registration observer handles login, missing markers, and access errors', async () => {
  const { observeRegistration } = await import('../src/account/registration-observer.ts')
  const { store } = fixture([`${pod}apps/PeriodTracker/`])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let markerStatus = 200
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => Promise.resolve(new Response(null, { status: markerStatus }))
  }
  const destinations: string[] = []
  const visibility: boolean[] = []
  const error = { textContent: '' }
  const options = {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    redirectMissingOnLogin: true,
    setContentVisible: (visible: boolean) => { visibility.push(visible) },
    setMenuVisible: () => {},
    setRegistered: () => {},
    navigateToRegistration: () => { destinations.push('/registration/') },
    navigateToPredict: () => { destinations.push('/calendar/') }
  }
  const check = observeRegistration(session, store, { textContent: '' }, error, options).check
  await check()
  assert.deepEqual(destinations, [])
  assert.ok(handlers.login)
  handlers.login()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.deepEqual(destinations, ['/calendar/'])
  destinations.length = 0
  markerStatus = 404
  handlers.login()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.deepEqual(destinations, ['/registration/'])
  destinations.length = 0
  markerStatus = 403
  handlers.login()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.deepEqual(destinations, [])
  assert.match(error.textContent, /Unable to check your storage/)
  assert.equal(visibility.at(-1), false)
})

await test('login on another page waits for the identity and redirects once registered', async () => {
  const { store } = fixture([`${pod}apps/PeriodTracker/`])
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let requests = 0
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => { requests++; return Promise.resolve(new Response(null, { status: 200 })) }
  }
  const destinations: string[] = []
  observeRegistration(session, store, { textContent: '' }, { textContent: '' }, {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    redirectMissingOnLogin: false,
    setContentVisible: () => {},
    setMenuVisible: () => {},
    setRegistered: () => {},
    navigateToRegistration: () => { destinations.push('/registration/') },
    navigateToPredict: () => { destinations.push('/calendar/') }
  })
  assert.ok(handlers.sessionRestore)
  handlers.sessionRestore()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(requests, 0)
  assert.ok(handlers.login)
  handlers.login()
  session.webId = webId
  assert.ok(handlers.sessionChange)
  handlers.sessionChange()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(requests, 1)
  assert.deepEqual(destinations, ['/calendar/'])
})

await test('Get started navigation follows registration and session state', async () => {
  const { store, graph } = fixture([`${pod}apps/PeriodTracker/`])
  const otherWebId = 'https://other.example.test/profile/card#me'
  graph.add(rdf.sym(otherWebId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(otherWebId.split('#')[0]))
  const load = store.fetcher.load.bind(store.fetcher)
  store.fetcher.load = (url) => url === otherWebId ? Promise.resolve() : load(url)
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let markerStatus = 200
  let resolveFetch: ((response: Response) => void) | undefined
  let delayed = false
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => delayed
      ? new Promise<Response>((resolve) => { resolveFetch = resolve })
      : Promise.resolve(new Response(null, { status: markerStatus }))
  }
  const visibility: boolean[] = []
  const registered: boolean[] = []
  const error = { textContent: '' }
  const observer = observeRegistration(session, store, { textContent: '' }, error, {
    registrationPage: false,
    homePage: false,
    protectedPage: false,
    redirectMissingOnLogin: false,
    setContentVisible: () => {},
    setMenuVisible: (visible: boolean) => { visibility.push(visible) },
    setRegistered: (value: boolean) => { registered.push(value) },
    navigateToRegistration: () => {},
    navigateToPredict: () => {}
  })
  await observer.check()
  assert.equal(visibility.at(-1), false)
  assert.ok(handlers.sessionRestore)
  handlers.sessionRestore()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(visibility.at(-1), false)
  markerStatus = 404
  session.webId = otherWebId
  assert.ok(handlers.sessionChange)
  handlers.sessionChange()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(visibility.at(-1), true)
  markerStatus = 403
  await observer.check()
  assert.equal(visibility.at(-1), false)
  assert.match(error.textContent, /Unable to check your storage/)
  delayed = true
  const staleBeforeSuccess = observer.check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  observer.markRegistered()
  assert.equal(registered.at(-1), true)
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 404 }))
  await staleBeforeSuccess
  assert.equal(visibility.at(-1), false)
  const pending = observer.check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(visibility.at(-1), false)
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  assert.equal(visibility.at(-1), true)
  assert.equal(registered.at(-1), false)
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 200 }))
  await pending
  assert.equal(visibility.at(-1), true)
})

await test('protected pages require a confirmed registration', async () => {
  const { store, graph } = fixture([`${pod}apps/PeriodTracker/`])
  const otherWebId = 'https://other.example.test/profile/card#me'
  graph.add(rdf.sym(otherWebId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(otherWebId.split('#')[0]))
  const load = store.fetcher.load.bind(store.fetcher)
  store.fetcher.load = (url) => url === otherWebId ? Promise.resolve() : load(url)
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let markerStatus = 200
  let delayed = false
  let resolveFetch: ((response: Response) => void) | undefined
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: false,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => delayed
      ? new Promise<Response>((resolve) => { resolveFetch = resolve })
      : Promise.resolve(new Response(null, { status: markerStatus }))
  }
  const allowed: boolean[] = []
  const destinations: string[] = []
  const error = { textContent: '' }
  const observer = observeRegistration(session, store, { textContent: '' }, error, {
    registrationPage: false,
    homePage: false,
    protectedPage: true,
    redirectMissingOnLogin: false,
    setContentVisible: () => {},
    setMenuVisible: () => {},
    setRegistered: (value: boolean) => { allowed.push(value) },
    navigateToRegistration: () => { destinations.push('/registration/') },
    navigateToPredict: () => { destinations.push('/calendar/') }
  })
  await observer.check()
  assert.equal(allowed.at(-1), false)
  assert.deepEqual(destinations, ['/registration/'])
  destinations.length = 0
  session.isActive = true
  await observer.check()
  assert.equal(allowed.at(-1), true)
  assert.deepEqual(destinations, [])
  markerStatus = 404
  session.webId = otherWebId
  assert.ok(handlers.sessionChange)
  handlers.sessionChange()
  assert.equal(allowed.at(-1), false)
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(allowed.at(-1), false)
  assert.deepEqual(destinations, ['/registration/'])
  destinations.length = 0
  markerStatus = 403
  await observer.check()
  assert.equal(allowed.at(-1), false)
  assert.deepEqual(destinations, [])
  assert.match(error.textContent, /Unable to check your storage/)
  delayed = true
  const pending = observer.check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(allowed.at(-1), false)
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  assert.deepEqual(destinations, ['/registration/'])
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 200 }))
  await pending
  assert.equal(allowed.at(-1), false)
  assert.deepEqual(destinations, ['/registration/'])
})

await test('Home stays available only when registration is absent', async () => {
  const { store, graph } = fixture([`${pod}apps/PeriodTracker/`])
  const otherWebId = 'https://other.example.test/profile/card#me'
  graph.add(rdf.sym(otherWebId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(otherWebId.split('#')[0]))
  const load = store.fetcher.load.bind(store.fetcher)
  store.fetcher.load = (url) => url === otherWebId ? Promise.resolve() : load(url)
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  let markerStatus = 200
  let delayed = false
  let resolveFetch: ((response: Response) => void) | undefined
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch: () => delayed
      ? new Promise<Response>((resolve) => { resolveFetch = resolve })
      : Promise.resolve(new Response(null, { status: markerStatus }))
  }
  const content: boolean[] = []
  const menu: boolean[] = []
  const destinations: string[] = []
  const error = { textContent: '' }
  const observer = observeRegistration(session, store, { textContent: '' }, error, {
    registrationPage: false,
    homePage: true,
    protectedPage: false,
    redirectMissingOnLogin: true,
    setContentVisible: (visible: boolean) => { content.push(visible) },
    setMenuVisible: (visible: boolean) => { menu.push(visible) },
    setRegistered: () => {},
    navigateToRegistration: () => { destinations.push('/registration/') },
    navigateToPredict: () => { destinations.push('/calendar/') }
  })
  await observer.check()
  assert.equal(content.at(-1), false)
  assert.equal(menu.at(-1), false)
  assert.deepEqual(destinations, ['/calendar/'])
  destinations.length = 0
  markerStatus = 404
  session.webId = otherWebId
  assert.ok(handlers.sessionChange)
  handlers.sessionChange()
  assert.equal(content.at(-1), false)
  await new Promise<void>((resolve) => setImmediate(resolve))
  assert.equal(content.at(-1), true)
  assert.equal(menu.at(-1), true)
  assert.deepEqual(destinations, [])
  markerStatus = 403
  await observer.check()
  assert.equal(content.at(-1), false)
  assert.equal(menu.at(-1), false)
  assert.match(error.textContent, /Unable to check your storage/)
  delayed = true
  const pending = observer.check()
  await new Promise<void>((resolve) => setImmediate(resolve))
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  assert.equal(content.at(-1), true)
  assert.equal(menu.at(-1), true)
  assert.deepEqual(destinations, [])
  assert.ok(resolveFetch)
  resolveFetch(new Response(null, { status: 200 }))
  await pending
  assert.equal(content.at(-1), true)
  assert.equal(menu.at(-1), true)
  assert.deepEqual(destinations, [])
})

await test('registration falls back to full name and rejects missing storage', async () => {
  const { loadWebIdProfile } = await import('../src/shared/solid/webid.ts')
  const { store, graph } = fixture([])
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/2006/vcard/ns#fn'), rdf.literal('Example Name'), rdf.sym(webId.split('#')[0]))
  const result = await loadWebIdProfile(store, webId)
  assert.equal(result.name, 'Example Name')
  const { store: missing } = fixture([])
  missing.fetcher = { async load () {} }
  await assert.rejects(loadWebIdProfile(missing, webId), /No Solid storage/)
})

await test('registration profile offers all advertised storages and a neutral welcome without a name', async () => {
  const { loadWebIdProfile } = await import('../src/shared/solid/webid.ts')
  const { store, graph } = fixture([])
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym('https://second.example.test/'), rdf.sym(webId.split('#')[0]))
  const result = await loadWebIdProfile(store, webId)
  assert.equal(result.name, null)
  assert.deepEqual(new Set(result.storages), new Set([pod, 'https://second.example.test/']))
})

await test('registration stops on denied access and changed session without further writes', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  let calls = 0
  await assert.rejects(registerPod(pod, () => {
    calls++
    return Promise.resolve(new Response(null, { status: 403 }))
  }, () => {}), /HTTP 403/)
  assert.equal(calls, 1)

  calls = 0
  await assert.rejects(registerPod(pod, () => {
    calls++
    return Promise.resolve(new Response(null, { status: 404 }))
  }, () => {
    if (calls) throw new Error('Session changed')
  }), /Session changed/)
  assert.equal(calls, 1)
})

await test('registration verifies write access even when the containers already exist', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  let writes = 0
  await assert.rejects(registerPod(pod, (_url, init) => {
    if (init?.method === 'PUT') {
      writes++
      return Promise.resolve(new Response(null, { status: 403 }))
    }
    return Promise.resolve(new Response('', { status: 200 }))
  }, () => {}), /HTTP 403/)
  assert.equal(writes, 1)
})

await test('registration handles concurrently created containers and rejects bad readback', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  let containerRaces = 0
  await assert.rejects(registerPod(pod, (url, init) => {
    if (init?.method === 'PUT' && url.endsWith('/')) {
      containerRaces++
      return Promise.resolve(new Response(null, { status: 412 }))
    }
    if (init?.method === 'PUT') return Promise.resolve(new Response(null, { status: 201 }))
    if (url.endsWith('/')) return Promise.resolve(new Response(null, { status: 404 }))
    return Promise.resolve(new Response('invalid RDF', { status: 200 }))
  }, () => {}))
  assert.equal(containerRaces, 2)
})

await test('registration rejects a mismatched application version on readback', async () => {
  const { registerPod } = await import('../src/shared/solid/pod.ts')
  let metadata = ''
  const fetch = (url: string, init?: RequestInit): Promise<Response> => {
    if (init?.method === 'PUT' && url.endsWith('/')) return Promise.resolve(new Response(null, { status: 201 }))
    if (init?.method === 'PUT') {
      assert.ok(typeof init.body === 'string')
      metadata = init.body
      return Promise.resolve(new Response(null, { status: 201 }))
    }
    if (url.endsWith('/')) return Promise.resolve(new Response('', { status: 200 }))
    const tampered = metadata.replace(
      `  schema:softwareVersion "${applicationVersion}" .`,
      '  schema:softwareVersion "incorrect" .'
    )
    return Promise.resolve(new Response(tampered, { status: 200 }))
  }
  await assert.rejects(registerPod(pod, fetch, () => {}), /registration metadata could not be verified/)
})

await test('registration dialog requires consent and reports registration errors', async (context) => {
  const { bindRegistrationDialog } = await import('../src/registration/dialog.ts')
  class Element {
    textContent = ''
    checked = false
    hidden = false
    disabled = false
    open = false
    value = ''
    handlers: Record<string, (event: { preventDefault(): void }) => void> = {}
    addEventListener (name: string, handler: (event: { preventDefault(): void }) => void) { this.handlers[name] = handler }
    showModal () { this.open = true }
    close () { this.open = false; this.handlers.close?.({ preventDefault () {} }) }
    replaceChildren () { this.value = '' }
    add (option: { value: string }) { if (!this.value) this.value = option.value }
  }
  const elements: Record<string, Element> = {}
  for (const id of ['open-registration', 'registration-dialog', 'close-registration', 'registration-dialog-title', 'registration-form', 'registration-consent', 'registration-storage', 'registration-storage-label', 'submit-registration', 'registration-status', 'registration-error']) elements[id] = new Element()
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const originalOption = Object.getOwnPropertyDescriptor(globalThis, 'Option')
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const destinations: string[] = []
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: (selector: string) => elements[selector.slice(1)] } })
  Object.defineProperty(globalThis, 'Option', { configurable: true, value: class { constructor (_label: string, public value: string) {} } })
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { assign: (destination: string) => destinations.push(destination) } } })
  const { store, graph } = fixture([])
  graph.add(rdf.sym(webId), rdf.sym('http://www.w3.org/2006/vcard/ns#nickname'), rdf.literal('<Example>'), rdf.sym(webId.split('#')[0]))
  let requests = 0
  let finishRequest: ((response: Response) => void) | undefined
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> } = {
    isActive: true,
    webId,
    events: { on (event, handler) { handlers[event] = handler } },
    authFetch () {
      requests++
      return new Promise<Response>((resolve) => { finishRequest = resolve })
    }
  }
  const event = { preventDefault () {} }
  let registered = 0
  try {
    bindRegistrationDialog(session, store, () => { registered++ })
    elements['open-registration'].handlers.click(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.equal(elements['registration-dialog-title'].textContent, 'Welcome <Example>')
    assert.equal(elements['submit-registration'].disabled, true)
    elements['registration-form'].handlers.submit(event)
    assert.equal(requests, 0)
    assert.match(elements['registration-error'].textContent, /consent/i)
    elements['registration-consent'].checked = true
    elements['registration-consent'].handlers.change(event)
    assert.equal(elements['submit-registration'].disabled, false)
    elements['registration-form'].handlers.submit(event)
    elements['registration-form'].handlers.submit(event)
    assert.equal(requests, 1)
    session.isActive = false
    assert.ok(handlers.logout)
    handlers.logout()
    assert.match(elements['registration-error'].textContent, /session/i)
    assert.equal(elements['submit-registration'].disabled, true)
    assert.ok(finishRequest)
    finishRequest(new Response(null, { status: 404 }))
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.equal(requests, 1)

    elements['registration-dialog'].close()
    assert.deepEqual(destinations, [])
    session.isActive = true
    elements['open-registration'].handlers.click(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    elements['registration-consent'].checked = true
    elements['registration-consent'].handlers.change(event)
    const log = context.mock.method(console, 'error', () => {})
    elements['registration-form'].handlers.submit(event)
    assert.ok(finishRequest)
    finishRequest(new Response(null, { status: 403 }))
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.equal(elements['registration-error'].textContent, 'There was a problem. Please contact your Pod admin.')
    assert.equal(elements['registration-status'].textContent, '')
    assert.equal(elements['submit-registration'].disabled, false)
    assert.equal(log.mock.callCount(), 1)
    assert.equal(registered, 0)
    elements['close-registration'].handlers.click(event)
    assert.deepEqual(destinations, [])
    elements['open-registration'].handlers.click(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    elements['registration-consent'].checked = true
    elements['registration-consent'].handlers.change(event)

    const resources = new Map<string, string>()
    session.authFetch = (url, init) => {
      requests++
      if (init?.method === 'PUT') {
        assert.ok(typeof init.body === 'string')
        resources.set(url, init.body)
        return Promise.resolve(new Response(null, { status: 201 }))
      }
      return Promise.resolve(resources.has(url) ? new Response(resources.get(url), { status: 200 }) : new Response(null, { status: 404 }))
    }
    elements['registration-form'].handlers.submit(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.equal(elements['registration-status'].textContent, 'Registration complete. Your app storage is ready.')
    assert.equal(elements['submit-registration'].disabled, true)
    assert.equal(registered, 1)
    assert.deepEqual(destinations, [])
    elements['registration-consent'].checked = false
    elements['registration-consent'].handlers.change(event)
    elements['registration-consent'].checked = true
    elements['registration-consent'].handlers.change(event)
    assert.equal(elements['submit-registration'].disabled, true)
    const completedRequests = requests
    elements['registration-form'].handlers.submit(event)
    assert.equal(requests, completedRequests)
    elements['close-registration'].handlers.click(event)
    assert.deepEqual(destinations, ['/calendar/'])
    elements['open-registration'].handlers.click(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    elements['registration-consent'].checked = true
    elements['registration-consent'].handlers.change(event)
    assert.equal(elements['submit-registration'].disabled, false)
    session.authFetch = (_url, init) => Promise.resolve(new Response(null, { status: init?.method === 'PUT' ? 412 : 200 }))
    elements['registration-form'].handlers.submit(event)
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.deepEqual(destinations, ['/calendar/', '/calendar/'])
    assert.equal(registered, 2)
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument)
    else Reflect.deleteProperty(globalThis, 'document')
    if (originalOption) Object.defineProperty(globalThis, 'Option', originalOption)
    else Reflect.deleteProperty(globalThis, 'Option')
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

await test('registration status messages are centered', () => {
  const css = fs.readFileSync(new URL('../src/shared/app.css', import.meta.url), 'utf8')
  assert.match(css, /#registration-status\s*\{\s*text-align:\s*center;\s*\}/)
})
