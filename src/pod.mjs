import { sym } from 'rdflib';

const storagePredicate = sym('http://www.w3.org/ns/pim/space#storage');
const containsPredicate = sym('http://www.w3.org/ns/ldp#contains');

export async function hasTrackerContainer(store, webId) {
  await store.fetcher.load(webId);
  const profileDocument = sym(webId.split('#')[0]);
  const storage = store.any(sym(webId), storagePredicate, null, profileDocument);
  if (!storage) throw new Error('No Solid storage is listed in the WebID profile.');

  const pod = storage.value;
  if (!pod.endsWith('/')) throw new Error('The Solid storage URL is not a container URL.');
  await store.fetcher.load(pod);
  const target = new URL('periodTracker/', pod).href;
  return store.each(sym(pod), containsPredicate, null, sym(pod)).some((item) => item.value === target);
}

export function observePod(session, store, status, error, navigate) {
  let generation = 0;

  async function check() {
    const current = ++generation;
    const webId = session.webId ?? session.info?.webId;
    const active = session.isActive ?? session.info?.isLoggedIn;
    if (!active || !webId) {
      status.textContent = '';
      error.textContent = '';
      return;
    }

    status.textContent = 'Checking your Solid Pod...';
    error.textContent = '';
    try {
      const exists = await hasTrackerContainer(store, webId);
      if (current !== generation) return;
      status.textContent = '';
      if (!exists) navigate();
    } catch {
      if (current !== generation) return;
      status.textContent = '';
      error.textContent = 'Unable to check your Solid Pod. Check your connection and permissions.';
    }
  }

  for (const event of ['login', 'logout', 'sessionRestore', 'sessionChange']) {
    session.events.on(event, check);
  }
  return check;
}
