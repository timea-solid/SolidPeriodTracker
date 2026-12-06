export type SessionEvent = 'login' | 'logout' | 'sessionRestore' | 'sessionChange'

export interface Session {
  webId?: string;
  isActive?: boolean;
  info?: { webId?: string; isLoggedIn?: boolean };
  events: { on(event: SessionEvent, handler: () => void): void };
}

export function observeLogoutRedirect (
  session: Session,
  options: {
    getPath(): string;
    navigateToHome(): void;
  }
): void {
  session.events.on('logout', () => {
    const path = options.getPath()
    if (path !== '/' && path !== '/index.html') options.navigateToHome()
  })
}

export type StatusElement = Pick<Node, 'textContent'>

export function observePredictAccess (
  session: Session,
  options: {
    isRegistered(): boolean;
    setMenuVisible(visible: boolean): void;
    setContentVisible(visible: boolean): void;
    navigateToHome(): void;
  }
): { update(available: boolean): void } {
  let checked = false

  function update (available: boolean) {
    checked = true
    const loggedIn = session.isActive ?? session.info?.isLoggedIn
    const visible = available && loggedIn === true && options.isRegistered()
    options.setMenuVisible(visible)
    options.setContentVisible(visible)
    if (available && loggedIn === false) options.navigateToHome()
  }

  for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange'] as const) {
    session.events.on(event, () => {
      if (checked) update(true)
    })
  }
  return { update }
}

export async function bindSession (
  authn: { checkUser(): Promise<unknown> },
  session: Session,
  status: StatusElement | null,
  error: StatusElement | null
): Promise<void> {
  function updateSession () {
    const webId = session.webId ?? session.info?.webId
    const loggedIn = session.isActive ?? session.info?.isLoggedIn
    if (error) error.textContent = ''
    if (status) {
      status.textContent = loggedIn
        ? webId ? 'You are signed in.' : 'Signed in, but your account identity is unavailable.'
        : 'You are not signed in.'
    }
  }

  for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange'] as const) {
    session.events.on(event, updateSession)
  }

  try {
    await authn.checkUser()
    updateSession()
  } catch {
    if (status) status.textContent = 'Session status unavailable.'
    if (error) error.textContent = 'Unable to restore your session. Please try signing in again.'
  }
}
