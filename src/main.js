import 'solid-ui/components/provider';
import 'solid-ui/components/account';
import 'solid-ui/components/button';
import 'solid-ui/theme.css';
import '@picocss/pico/css/pico.pink.min.css';
import { authn, authSession, store } from 'solid-logic';
import { observePod } from './pod.mjs';
import { bindSession } from './session.mjs';
import './app.css';

const podStatus = document.querySelector('[data-pod-status]');
const podError = document.querySelector('[data-pod-error]');
const checkPod = podStatus && podError
  ? observePod(authSession, store, podStatus, podError, () => window.location.assign('/registrationIntro/'))
  : null;

bindSession(
  authn,
  authSession,
  document.querySelector('[data-session-status]'),
  document.querySelector('[data-session-error]')
).then(() => checkPod?.());
