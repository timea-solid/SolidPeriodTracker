import { graph, parse, sym } from 'rdflib'
import type { Store } from 'rdflib'
import { dcterms, ldp, owl, schema, xsd } from '../../data/prefixes.js'
import {
  PERIOD_TRACKER_CONTAINER_PATH,
  VOCABULARY_URL,
  VOCABULARY_VERSION
} from '../../data/SolidPeriodTrackerVocabulary.js'
import { readWebIdProfile } from './webid.ts'

export type TrackerStore = Pick<Store, 'any' | 'each'> & {
  fetcher: { load(url: string): Promise<unknown> };
}

const containsPredicate = sym(ldp + 'contains')
const application = sym('https://solidperiodtracker.github.io/')

async function findTrackerContainer (store: TrackerStore, webId: string, matches: (url: string) => Promise<boolean>): Promise<boolean> {
  const { storages } = await readWebIdProfile(store, webId)
  if (!storages.length) throw new Error('No Solid storage is listed in the WebID profile.')

  for (const storage of storages) {
    const pod = storage.value
    if (!pod.endsWith('/')) throw new Error('The Solid storage URL is not a container URL.')
    await store.fetcher.load(pod)
    const tracker = new URL(PERIOD_TRACKER_CONTAINER_PATH, pod).href
    const app = new URL('../', tracker).href
    if (!store.each(sym(pod), containsPredicate, null, sym(pod)).some((item) => item.value === app)) continue
    await store.fetcher.load(app)
    if (store.each(sym(app), containsPredicate, null, sym(app)).some((item) => item.value === tracker) && await matches(tracker)) return true
  }
  return false
}

export async function hasTrackerContainer (store: TrackerStore, webId: string): Promise<boolean> {
  return findTrackerContainer(store, webId, () => Promise.resolve(true))
}

export async function hasTrackerRegistration (
  store: TrackerStore,
  webId: string,
  fetch: (url: string) => Promise<Response>
): Promise<boolean> {
  return findTrackerContainer(store, webId, async (tracker) => {
    const response = await fetch(new URL('registration.ttl', tracker).href)
    if (response.status === 404) return false
    if (!response.ok) throw new Error(`Unable to check registration (HTTP ${response.status}).`)
    return true
  })
}

export async function registerPod (
  storage: string,
  fetch: (url: string, init?: RequestInit) => Promise<Response>,
  checkSession: () => void,
  created = new Date()
): Promise<'created' | 'existing'> {
  const root = new URL(storage)
  if (
    (root.protocol !== 'https:' && root.protocol !== 'http:') ||
    !root.pathname.endsWith('/') ||
    root.search ||
    root.hash
  ) {
    throw new Error('The Solid storage address is invalid.')
  }
  const tracker = new URL(PERIOD_TRACKER_CONTAINER_PATH, root).href
  const app = new URL('../', tracker).href
  const metadata = new URL('registration.ttl', tracker).href

  async function request (url: string, init?: RequestInit): Promise<Response> {
    checkSession()
    const response = await fetch(url, init)
    checkSession()
    return response
  }

  async function ensureContainer (url: string): Promise<void> {
    const response = await request(url)
    if (response.ok) return
    if (response.status !== 404) { throw new Error(`Unable to read Pod resource (HTTP ${response.status}).`) }
    const headers = {
      'Content-Type': 'text/turtle',
      'If-None-Match': '*',
      Link: `<${ldp}BasicContainer>; rel="type"`,
    }
    const write = await request(url, { method: 'PUT', headers, body: '' })
    if (!write.ok && write.status !== 412) { throw new Error(`Unable to create Pod resource (HTTP ${write.status}).`) }
  }

  await ensureContainer(app)
  await ensureContainer(tracker)
  const content = `@prefix dcterms: <${dcterms}> .\n@prefix owl: <${owl}> .\n@prefix schema: <${schema}> .\n@prefix xsd: <${xsd}> .\n<> dcterms:created "${created.toISOString()}"^^xsd:dateTime .\n<${application.value}> dcterms:conformsTo <${VOCABULARY_URL}>;\n  owl:versionInfo "${VOCABULARY_VERSION}";\n  schema:softwareVersion "${__APP_VERSION__}" .\n`
  const write = await request(metadata, {
    method: 'PUT',
    headers: { 'Content-Type': 'text/turtle', 'If-None-Match': '*' },
    body: content,
  })
  if (write.status === 412) {
    const existing = await request(metadata)
    if (!existing.ok) {
      throw new Error(`Unable to verify Pod access (HTTP ${existing.status}).`)
    }
    return 'existing'
  }
  if (!write.ok) { throw new Error(`Unable to create Pod resource (HTTP ${write.status}).`) }
  const verification = await request(metadata)
  if (!verification.ok) {
    throw new Error(
      `Unable to verify Pod access (HTTP ${verification.status}).`
    )
  }
  const contents = await verification.text()
  checkSession()
  const data = graph()
  parse(contents, data, metadata, 'text/turtle')
  const subject = sym(metadata)
  const ontology = data.any(
    application,
    sym(dcterms + 'conformsTo')
  )
  const version = data.any(
    application,
    sym(owl + 'versionInfo')
  )
  const applicationVersion = data.any(
    application,
    sym(schema + 'softwareVersion')
  )
  const date = data.any(subject, sym(dcterms + 'created'))
  if (
    ontology?.value !== VOCABULARY_URL ||
    version?.value !== VOCABULARY_VERSION ||
    applicationVersion?.value !== __APP_VERSION__ ||
    date?.value !== created.toISOString()
  ) {
    throw new Error('The registration metadata could not be verified.')
  }
  return 'created'
}
