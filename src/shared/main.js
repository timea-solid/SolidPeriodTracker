import 'solid-ui/components/provider';
import 'solid-ui/components/account';
import 'solid-ui/components/button';
import { authn, authSession, store } from 'solid-logic';
import { observePod } from '../account/pod.mjs';
import { bindSession } from '../account/session.mjs';

const podStatus = document.querySelector('[data-pod-status]');
const podError = document.querySelector('[data-pod-error]');
const checkPod = podStatus && podError
  ? observePod(authSession, store, podStatus, podError, () => window.location.assign('/registration/'))
  : null;

bindSession(
  authn,
  authSession,
  document.querySelector('[data-session-status]'),
  document.querySelector('[data-session-error]')
).then(() => checkPod?.());
