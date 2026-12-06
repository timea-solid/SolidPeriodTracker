import type { Session } from '../account/session.ts'
import { registerPod } from '../shared/solid/pod.ts'
import type { TrackerStore } from '../shared/solid/pod.ts'
import { loadWebIdProfile } from '../shared/solid/webid.ts'

export function bindRegistrationDialog (
  session: Session & { authFetch(input: string, init?: RequestInit): Promise<Response> },
  store: TrackerStore,
  onRegistered: () => void
): void {
  const open = document.querySelector<HTMLButtonElement>('#open-registration')
  const dialog = document.querySelector<HTMLDialogElement>('#registration-dialog')
  const close = document.querySelector<HTMLButtonElement>('#close-registration')
  const title = document.querySelector<HTMLElement>('#registration-dialog-title')
  const form = document.querySelector<HTMLFormElement>('#registration-form')
  const consent = document.querySelector<HTMLInputElement>('#registration-consent')
  const storage = document.querySelector<HTMLSelectElement>('#registration-storage')
  const storageLabel = document.querySelector<HTMLLabelElement>('#registration-storage-label')
  const submit = document.querySelector<HTMLButtonElement>('#submit-registration')
  const status = document.querySelector<HTMLElement>('#registration-status')
  const error = document.querySelector<HTMLElement>('#registration-error')

  if (!open || !dialog || !close || !title || !form || !consent || !storage || !storageLabel || !submit || !status || !error) {
    throw new Error('Registration dialog is missing required elements.')
  }

  let webId: string | undefined
  let generation = 0
  let busy = false
  let completed = false

  function assertSession (expected: string): void {
    const active = session.isActive ?? session.info?.isLoggedIn
    const current = session.webId ?? session.info?.webId
    if (!active || current !== expected) throw new Error('Your session changed. Please sign in and try again.')
  }

  function updateSubmit (): void {
    submit!.disabled = busy || completed || !webId || !consent!.checked || !storage!.value
  }

  open.addEventListener('click', () => {
    const current = session.webId ?? session.info?.webId
    const active = session.isActive ?? session.info?.isLoggedIn
    if (!active || !current) {
      const sessionError = document.querySelector('[data-session-error]')
      if (sessionError) sessionError.textContent = 'Please sign in before registering.'
      return
    }
    const request = ++generation
    webId = undefined
    completed = false
    consent.checked = false
    storage.replaceChildren()
    storage.hidden = true
    storageLabel.hidden = true
    title.textContent = 'Welcome'
    error.textContent = ''
    status.textContent = 'Loading your profile...'
    updateSubmit()
    dialog.showModal()
    loadWebIdProfile(store, current).then((profile) => {
      if (request !== generation || !dialog.open) return
      assertSession(current)
      if (profile.name) title.textContent = `Welcome ${profile.name}`
      if (profile.storages.length > 1) {
        storage.add(new Option('Choose a storage location', ''))
        storage.hidden = false
        storageLabel.hidden = false
      }
      for (const location of profile.storages) storage.add(new Option(location, location))
      webId = current
      status.textContent = ''
      updateSubmit()
    }).catch(() => {
      if (request !== generation || !dialog.open) return
      console.error('Unable to load your registration profile.')
      status.textContent = ''
      error.textContent = 'Unable to load your profile or Pod storage. Check your connection and permissions.'
    })
  })

  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    generation++
    webId = undefined
    updateSubmit()
    if (completed) window.location.assign('/calendar/')
  })
  for (const event of ['login', 'logout', 'sessionChange', 'sessionRestore'] as const) {
    session.events.on(event, () => {
      if (!dialog.open || !webId) return
      const active = session.isActive ?? session.info?.isLoggedIn
      const current = session.webId ?? session.info?.webId
      if (active && current === webId) return
      generation++
      webId = undefined
      status.textContent = ''
      error.textContent = 'Your session changed. Please sign in and open registration again.'
      updateSubmit()
    })
  }
  consent.addEventListener('change', updateSubmit)
  storage.addEventListener('change', updateSubmit)

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (busy || completed) return
    if (!webId || !consent.checked || !storage.value) {
      error.textContent = 'Select your storage and consent before registering.'
      return
    }
    const current = webId
    const request = generation
    busy = true
    error.textContent = ''
    status.textContent = 'Creating your app storage...'
    updateSubmit()
    registerPod(storage.value, (url, init) => session.authFetch(url, init), () => {
      if (request !== generation || !dialog.open) throw new Error('Registration dialog was closed.')
      assertSession(current)
    }).then((result) => {
      if (request !== generation || !dialog.open) return
      onRegistered()
      if (result === 'existing') {
        window.location.assign('/calendar/')
        return
      }
      completed = true
      status.textContent = 'Registration complete. Your app storage is ready.'
    }).catch(() => {
      if (request !== generation || !dialog.open) return
      console.error('Unable to register Pod storage.')
      status.textContent = ''
      error.textContent = 'There was a problem. Please contact your Pod admin.'
    }).finally(() => {
      busy = false
      updateSubmit()
    })
  })
}
