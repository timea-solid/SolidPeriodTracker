export async function bindSession(authn, session, status, error) {
  function updateSession() {
    const webId = session.webId ?? session.info?.webId;
    const loggedIn = session.isActive ?? session.info?.isLoggedIn;
    if (error) error.textContent = '';
    if (status) {
      status.textContent = loggedIn
        ? webId ? `You are signed in with WebID: ${webId}` : 'Signed in, but your WebID is unavailable.'
        : 'You are not signed in.';
    }
  }

  for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange']) {
    session.events.on(event, updateSession);
  }

  try {
    await authn.checkUser();
    updateSession();
  } catch {
    if (status) status.textContent = 'Session status unavailable.';
    if (error) error.textContent = 'Unable to restore the Solid session. Please try signing in again.';
  }
}
