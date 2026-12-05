import { sym } from 'rdflib'
import type { Store } from 'rdflib'
import type { Session, StatusElement } from './session.ts'

export type TrackerStore = Pick<Store, 'any' | 'each'> & {
  fetcher: { load(url: string): Promise<unknown> };
}

const storagePredicate = sym('http://www.w3.org/ns/pim/space#storage')
const containsPredicate = sym('http://www.w3.org/ns/ldp#contains')

export async function hasTrackerContainer (store: TrackerStore, webId: string): Promise<boolean> {
  await store.fetcher.load(webId)
  const profileDocument = sym(webId.split('#')[0])
  const storage = store.any(sym(webId), storagePredicate, null, profileDocument)
  if (!storage) throw new Error('No Solid storage is listed in the WebID profile.')

  const pod = storage.value
  if (!pod.endsWith('/')) throw new Error('The Solid storage URL is not a container URL.')
  await store.fetcher.load(pod)
  const target = new URL('periodTracker/', pod).href
  return store.each(sym(pod), containsPredicate, null, sym(pod)).some((item) => item.value === target)
}

export function observePod (
  session: Session,
  store: TrackerStore,
  status: StatusElement,
  error: StatusElement,
  navigate: () => void
): () => Promise<void> {
  let generation = 0

  async function check () {
    const current = ++generation
    const webId = session.webId ?? session.info?.webId
    const active = session.isActive ?? session.info?.isLoggedIn
    if (!active || !webId) {
      status.textContent = ''
      error.textContent = ''
      return
    }

    status.textContent = 'Checking your storage...'
    error.textContent = ''
    try {
      const exists = await hasTrackerContainer(store, webId)
      if (current !== generation) return
      status.textContent = ''
      if (!exists) navigate()
    } catch {
      if (current !== generation) return
      status.textContent = ''
      error.textContent = 'Unable to check your storage. Check your connection and permissions.'
    }
  }

  for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange'] as const) {
    session.events.on(event, () => {
      check().catch(() => {
        console.error('Unable to check your storage.')
        error.textContent = 'Unable to check your storage. Check your connection and permissions.'
      })
    })
  }
  return check
}
