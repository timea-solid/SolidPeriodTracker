import 'solid-ui/components/provider'
import 'solid-ui/components/account'
import 'solid-ui/components/button'
import { authn, authSession, store } from 'solid-logic'
import { observePod } from '../account/pod.ts'
import { bindSession } from '../account/session.ts'

const podStatus = document.querySelector('[data-pod-status]')
const podError = document.querySelector('[data-pod-error]')
const sessionError = document.querySelector('[data-session-error]')
const checkPod = podStatus && podError
  ? observePod(authSession, store, podStatus, podError, () => window.location.assign('/registration/'))
  : null

bindSession(
  authn,
  authSession,
  document.querySelector('[data-session-status]'),
  sessionError
).then(() => checkPod?.()).catch(() => {
  console.error('Unable to initialize the session or storage check.')
  if (sessionError) sessionError.textContent = 'Unable to initialize your account. Please try again.'
})
