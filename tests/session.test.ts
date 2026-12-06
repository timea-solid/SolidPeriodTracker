import test from 'node:test'
import assert from 'node:assert/strict'
import type { Session, SessionEvent } from '../src/account/session.ts'

await test('session display follows restore, identity changes and logout without revealing WebIDs', async () => {
  const { bindSession } = await import('../src/account/session.ts')
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = {
    isActive: true,
    webId: 'https://example.test/profile#me',
    events: { on (event, handler) { handlers[event] = handler } }
  }
  const status = { textContent: '' }
  const error = { textContent: '' }
  await bindSession({ checkUser: async () => {} }, session, status, error)
  assert.equal(status.textContent, 'You are signed in.')

  session.webId = 'https://other.example.test/profile#me'
  assert.ok(handlers.sessionChange)
  handlers.sessionChange()
  assert.equal(status.textContent, 'You are signed in.')
  session.webId = undefined
  handlers.sessionChange()
  assert.equal(status.textContent, 'Signed in, but your account identity is unavailable.')
  session.isActive = false
  assert.ok(handlers.logout)
  handlers.logout()
  assert.equal(status.textContent, 'You are not signed in.')
})

await test('logout always redirects to the main Home page', async () => {
  const { observeLogoutRedirect } = await import('../src/account/session.ts')
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: true, events: { on (event, handler) { handlers[event] = handler } } }
  let currentPath = '/calendar/'
  let redirects = 0
  observeLogoutRedirect(session, {
    getPath: () => currentPath,
    navigateToHome () {
      redirects++
      currentPath = '/'
    }
  })
  handlers.logout?.()
  assert.equal(currentPath, '/')
  assert.equal(redirects, 1)
  handlers.logout?.()
  assert.equal(redirects, 1, 'already on Home must not redirect again')
})

await test('session restoration errors are visible without revealing exception details', async () => {
  const { bindSession } = await import('../src/account/session.ts')
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const status = { textContent: '' }
  const error = { textContent: '' }
  const session: Session = { events: { on (event, handler) { handlers[event] = handler } } }
  await bindSession({ checkUser: () => Promise.reject(new Error('sensitive token')) }, session, status, error)
  assert.equal(error.textContent, 'Unable to restore your session. Please try signing in again.')

  session.isActive = true
  session.webId = 'https://example.test/profile#me'
  assert.ok(handlers.login)
  handlers.login()
  assert.equal(error.textContent, '')
  assert.equal(status.textContent, 'You are signed in.')
})

await test('Predict access requires a confirmed session and registration', async () => {
  const { observePredictAccess } = await import('../src/account/session.ts')
  const handlers: Partial<Record<SessionEvent, () => void>> = {}
  const session: Session = { isActive: false, events: { on (event, handler) { handlers[event] = handler } } }
  let menu = false
  let content = false
  let redirects = 0
  let registered = false
  const access = observePredictAccess(session, {
    isRegistered: () => registered,
    setMenuVisible (visible) { menu = visible },
    setContentVisible (visible) { content = visible },
    navigateToHome () { redirects++ }
  })

  handlers.sessionRestore?.()
  assert.equal(menu, false)
  assert.equal(content, false)
  assert.equal(redirects, 0)
  access.update(false)
  assert.equal(redirects, 0, 'restoration failure must not redirect')
  assert.equal(content, false)
  session.isActive = true
  handlers.login?.()
  assert.equal(menu, false)
  assert.equal(content, false, 'a signed-in user needs registration to see Predict')
  registered = true
  access.update(true)
  assert.equal(menu, true)
  assert.equal(content, true)
  assert.equal(redirects, 0)
  session.isActive = undefined
  handlers.sessionChange?.()
  assert.equal(menu, false)
  assert.equal(content, false)
  assert.equal(redirects, 0, 'unknown session state must not redirect')
  session.isActive = true
  handlers.sessionRestore?.()
  assert.equal(content, true)
  session.isActive = false
  handlers.logout?.()
  assert.equal(menu, false)
  assert.equal(content, false)
  assert.equal(redirects, 1)
})

await test('Predict handles direct visits after session restoration', async () => {
  const { observePredictAccess } = await import('../src/account/session.ts')
  const session: Session = { info: { isLoggedIn: true }, events: { on () {} } }
  let registered = false
  let redirects = 0
  let visible = false
  const access = observePredictAccess(session, {
    isRegistered: () => registered,
    setMenuVisible (value) { visible = value },
    setContentVisible () {},
    navigateToHome () { redirects++ }
  })
  access.update(true)
  assert.equal(visible, false)
  registered = true
  access.update(true)
  assert.equal(visible, true)
  assert.equal(redirects, 0)
  session.info = { isLoggedIn: false }
  access.update(true)
  assert.equal(visible, false)
  assert.equal(redirects, 1)
})

await test('Predict access integrates with session restoration and recovery', async () => {
  const { bindSession, observePredictAccess } = await import('../src/account/session.ts')
  const handlers: Partial<Record<SessionEvent, Array<() => void>>> = {}
  const session: Session = {
    info: { isLoggedIn: false },
    events: { on (event, handler) { (handlers[event] ??= []).push(handler) } }
  }
  const error = { textContent: '' }
  let rejectRestore: (reason: Error) => void = () => { throw new Error('Restore was not started.') }
  const restoring = bindSession({
    checkUser: () => new Promise((resolve, reject) => { rejectRestore = reject })
  }, session, null, error)
  let visible = false
  let redirects = 0
  let registered = false
  const access = observePredictAccess(session, {
    isRegistered: () => registered,
    setMenuVisible (value) { visible = value },
    setContentVisible (value) { assert.equal(value, visible) },
    navigateToHome () { redirects++ }
  })
  for (const handler of handlers.sessionRestore ?? []) handler()
  assert.equal(redirects, 0)
  rejectRestore(new Error('offline'))
  await restoring
  access.update(!error.textContent)
  assert.match(error.textContent, /Unable to restore/)
  assert.equal(visible, false)
  assert.equal(redirects, 0)
  session.info = { isLoggedIn: true }
  for (const handler of handlers.login ?? []) handler()
  assert.equal(visible, false, 'signed-in users without registration cannot see Predict')
  registered = true
  access.update(true)
  assert.equal(error.textContent, '')
  assert.equal(visible, true)
  session.info.isLoggedIn = false
  for (const handler of handlers.logout ?? []) handler()
  assert.equal(visible, false)
  assert.equal(redirects, 1)
})
