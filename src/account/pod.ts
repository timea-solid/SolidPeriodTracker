import { sym } from 'rdflib'
import type { Store } from 'rdflib'
import { ldp, space } from '../data/prefixes.js'
import type { Session, StatusElement } from './session.ts'

export type TrackerStore = Pick<Store, 'any' | 'each'> & {
  fetcher: { load(url: string): Promise<unknown> };
}

const storagePredicate = sym(space + 'storage')
const containsPredicate = sym(ldp + 'contains')

async function findTrackerContainer (store: TrackerStore, webId: string, matches: (url: string) => Promise<boolean>): Promise<boolean> {
  await store.fetcher.load(webId)
  const profileDocument = sym(webId.split('#')[0])
  const storages = store.each(sym(webId), storagePredicate, null, profileDocument)
  if (!storages.length) throw new Error('No Solid storage is listed in the WebID profile.')

  for (const storage of storages) {
    const pod = storage.value
    if (!pod.endsWith('/')) throw new Error('The Solid storage URL is not a container URL.')
    await store.fetcher.load(pod)
    const app = new URL('apps/', pod).href
    if (!store.each(sym(pod), containsPredicate, null, sym(pod)).some((item) => item.value === app)) continue
    await store.fetcher.load(app)
    const target = new URL('PeriodTracker/', app).href
    if (store.each(sym(app), containsPredicate, null, sym(app)).some((item) => item.value === target) && await matches(target)) return true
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

export function observeRegistration (
  session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> },
  store: TrackerStore,
  status: StatusElement,
  error: StatusElement,
  options: {
    registrationPage: boolean;
    homePage: boolean;
    protectedPage: boolean;
    redirectMissingOnLogin: boolean;
    setContentVisible(visible: boolean): void;
    setMenuVisible(visible: boolean): void;
    setRegistered(registered: boolean): void;
    navigateToRegistration(): void;
    navigateToPredict(): void;
  }
): { check: () => Promise<void>; markRegistered: () => void } {
  let generation = 0
  let loginPending = false
  let loginWebId: string | undefined

  async function check () {
    const current = ++generation
    const webId = session.webId ?? session.info?.webId
    const active = session.isActive ?? session.info?.isLoggedIn
    options.setContentVisible(false)
    options.setMenuVisible(false)
    options.setRegistered(false)
    status.textContent = ''
    error.textContent = ''
    if (active === false) {
      loginPending = false
      loginWebId = undefined
      options.setContentVisible(true)
      options.setMenuVisible(true)
      if (options.protectedPage) options.navigateToRegistration()
      return
    }
    if (!active || !webId) {
      error.textContent = 'Unable to check your storage. Check your connection and permissions.'
      return
    }
    if (loginPending && !loginWebId) loginWebId = webId
    if (loginWebId && loginWebId !== webId) {
      loginPending = false
      loginWebId = undefined
    }
    status.textContent = 'Checking your storage...'
    const isCurrentSession = () => current === generation &&
      (session.isActive ?? session.info?.isLoggedIn) &&
      (session.webId ?? session.info?.webId) === webId
    try {
      const exists = await hasTrackerRegistration(store, webId, (url) => session.authFetch(url))
      if (!isCurrentSession()) return
      status.textContent = ''
      const login = loginPending && loginWebId === webId
      loginPending = false
      loginWebId = undefined
      options.setMenuVisible(!exists)
      options.setRegistered(exists)
      if (exists && (options.registrationPage || options.homePage || login)) options.navigateToPredict()
      else if (!exists && (options.protectedPage || (login && options.redirectMissingOnLogin))) options.navigateToRegistration()
      else options.setContentVisible(true)
    } catch {
      if (!isCurrentSession()) return
      status.textContent = ''
      error.textContent = 'Unable to check your storage. Check your connection and permissions.'
    }
  }

  for (const event of ['login', 'logout', 'sessionChange', 'sessionRestore'] as const) {
    session.events.on(event, () => {
      if (event === 'login') {
        loginPending = true
        loginWebId = session.webId ?? session.info?.webId
      }
      if (event === 'logout') {
        loginPending = false
        loginWebId = undefined
      }
      check().catch(() => {
        console.error('Unable to check your storage.')
        error.textContent = 'Unable to check your storage. Check your connection and permissions.'
      })
    })
  }
  return {
    check,
    markRegistered () {
      generation++
      loginPending = false
      loginWebId = undefined
      status.textContent = ''
      error.textContent = ''
      options.setMenuVisible(false)
      options.setRegistered(true)
    }
  }
}
