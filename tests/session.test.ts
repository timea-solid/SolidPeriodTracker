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
