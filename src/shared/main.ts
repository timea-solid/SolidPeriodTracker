import 'solid-ui/components/provider'
import 'solid-ui/components/account'
import 'solid-ui/components/button'
import { authn, authSession, store } from 'solid-logic'
import { observeRegistration } from '../account/registration-observer.ts'
import { bindSession, observeLogoutRedirect, observePredictAccess } from '../account/session.ts'
import { bindRegistrationDialog } from '../registration/dialog.ts'

const main = document.querySelector('main')
if (!main) throw new Error('Page is missing its main element.')
const existingPodStatus = document.querySelector('[data-pod-status]')
const podStatus = existingPodStatus ?? document.createElement('p')
const podError = document.querySelector('[data-pod-error]') ?? document.createElement('p')
if (!existingPodStatus) {
  podStatus.setAttribute('data-pod-status', '')
  podStatus.setAttribute('aria-live', 'polite')
  podError.setAttribute('data-pod-error', '')
  podError.setAttribute('role', 'alert')
  main.prepend(podStatus, podError)
}
const sessionError = document.querySelector('[data-session-error]')
const registrationContent = document.querySelector<HTMLElement>('[data-registration-content]')
const registrationMenu = document.querySelector<HTMLElement>('.site-nav a[href="/registration/"]')
const homeContent = main.querySelector<HTMLElement>('[data-home-content]')
const homeMenu = document.querySelector<HTMLElement>('.site-nav a[href="/"]')
const predictContent = main.querySelector<HTMLElement>('[data-predict-content]')
const predictMenu = document.querySelector<HTMLElement>('.site-nav a[href="/calendar/"]')
const registeredContent = main.querySelector<HTMLElement>('[data-registered-content]')
const protectedPage = main.hasAttribute('data-registered-page')
if (protectedPage && !registeredContent) throw new Error('Registered page is missing its content.')
const registeredMenus = document.querySelectorAll<HTMLElement>('.site-nav a[href="/period-data/"], .site-nav a[href="/mood/"]')
const registrationViews = document.querySelectorAll<HTMLElement>('[data-registration-audience]')
let sessionChecked = false
let sessionAvailable = false
let registrationConfirmed = false

function updateRegistrationViews () {
  if (!sessionChecked) return
  const loggedIn = authSession.isActive ?? authSession.info?.isLoggedIn
  if (loggedIn === undefined) return
  for (const view of registrationViews) {
    view.hidden = view.dataset.registrationAudience === 'logged-in' ? !loggedIn : loggedIn
  }
}

for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange'] as const) {
  authSession.events.on(event, () => {
    if (sessionChecked) sessionAvailable = true
    updateRegistrationViews()
  })
}

const predictAccess = observePredictAccess(authSession, {
  isRegistered: () => registrationConfirmed,
  setMenuVisible: (visible) => predictMenu?.toggleAttribute('data-session-visible', visible),
  setContentVisible: (visible) => { if (predictContent) predictContent.hidden = !visible },
  navigateToHome: () => { if (predictContent) window.location.assign('/') }
})

const registration = observeRegistration(authSession, store, podStatus, podError, {
  registrationPage: !!registrationContent,
  homePage: !!homeContent,
  protectedPage,
  predictPage: !!predictContent,
  redirectMissingOnLogin: !!existingPodStatus && !registrationContent,
  setContentVisible (visible) {
    if (registrationContent) registrationContent.hidden = !visible || !sessionChecked
    if (homeContent) homeContent.hidden = !visible || !sessionChecked || !sessionAvailable
  },
  setMenuVisible (visible) {
    registrationMenu?.toggleAttribute('data-registration-visible', visible && sessionChecked)
    homeMenu?.toggleAttribute('data-registration-visible', visible && sessionChecked && sessionAvailable)
  },
  setRegistered (registered) {
    registrationConfirmed = registered
    for (const menu of registeredMenus) menu.toggleAttribute('data-registered-visible', registered && sessionChecked && sessionAvailable)
    if (registeredContent) registeredContent.hidden = !registered || !sessionChecked || !sessionAvailable
    predictAccess.update(sessionAvailable)
  },
  navigateToRegistration: () => {
    if (!protectedPage || (sessionChecked && sessionAvailable)) window.location.assign('/registration/')
  },
  navigateToPredict: () => {
    if (homeContent && (!sessionChecked || !sessionAvailable)) return
    if (window.location.pathname !== '/calendar/') window.location.assign('/calendar/')
  }
})

if (document.querySelector('#registration-dialog')) bindRegistrationDialog(authSession, store, registration.markRegistered)

const sessionInitialization = bindSession(
  authn,
  authSession,
  document.querySelector('[data-session-status]'),
  sessionError
)
observeLogoutRedirect(authSession, {
  getPath: () => window.location.pathname,
  navigateToHome: () => window.location.replace('/')
})

sessionInitialization.then(() => {
  sessionChecked = true
  sessionAvailable = !sessionError?.textContent
  predictAccess.update(sessionAvailable)
  updateRegistrationViews()
  return registration.check()
}).catch(() => {
  console.error('Unable to initialize the session or storage check.')
  if (sessionError) sessionError.textContent = 'Unable to initialize your account. Please try again.'
})
