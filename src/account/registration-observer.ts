import { hasTrackerRegistration } from '../shared/solid/pod.ts'
import type { TrackerStore } from '../shared/solid/pod.ts'
import type { Session, StatusElement } from './session.ts'

export function observeRegistration (
  session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> },
  store: TrackerStore,
  status: StatusElement,
  error: StatusElement,
  options: {
    registrationPage: boolean;
    homePage: boolean;
    protectedPage: boolean;
    predictPage?: boolean;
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
      else if (!exists && (options.protectedPage || (options.predictPage && active === true) || (login && options.redirectMissingOnLogin))) options.navigateToRegistration()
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
