const test = require('node:test');
const assert = require('node:assert/strict');
const rdf = require('rdflib');

const webId = 'https://example.test/profile/card#me';
const pod = 'https://example.test/';

function fixture(containers) {
  const store = rdf.graph();
  const loaded = [];
  store.fetcher = {
    async load(url) {
      loaded.push(url);
      if (url === webId) {
        store.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym(pod), rdf.sym(webId.split('#')[0]));
      } else if (url === pod) {
        for (const container of containers) {
          store.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(container), rdf.sym(pod));
        }
      } else {
        throw new Error('Unexpected request');
      }
    }
  };
  return { store, loaded };
}

test('Pod discovery detects the existing periodTracker container without writes', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.mjs');
  const { store, loaded } = fixture([`${pod}periodTracker/`]);
  assert.equal(await hasTrackerContainer(store, webId), true);
  assert.deepEqual(loaded, [webId, pod]);
});

test('Pod discovery distinguishes a missing container from inaccessible storage', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.mjs');
  const { store } = fixture([]);
  assert.equal(await hasTrackerContainer(store, webId), false);

  const inaccessible = rdf.graph();
  inaccessible.fetcher = { async load() { throw new Error('Access denied'); } };
  await assert.rejects(hasTrackerContainer(inaccessible, webId), /Access denied/);

  const noStorage = rdf.graph();
  noStorage.fetcher = { async load() {} };
  await assert.rejects(hasTrackerContainer(noStorage, webId), /storage/);
});

test('Pod discovery ignores claims from unrelated RDF documents', async () => {
  const { hasTrackerContainer } = await import('../src/account/pod.mjs');
  const { store } = fixture([]);
  const unrelated = rdf.sym('https://unrelated.example.test/data');
  store.add(rdf.sym(webId), rdf.sym('http://www.w3.org/ns/pim/space#storage'), rdf.sym('https://other.example.test/'), unrelated);
  store.add(rdf.sym(pod), rdf.sym('http://www.w3.org/ns/ldp#contains'), rdf.sym(`${pod}periodTracker/`), unrelated);
  assert.equal(await hasTrackerContainer(store, webId), false);
});

test('Pod access errors are visible and do not trigger registration', async () => {
  const { observePod } = await import('../src/account/pod.mjs');
  const store = rdf.graph();
  store.fetcher = { async load() { throw new Error('Access denied'); } };
  const session = { isActive: true, webId, events: { on() {} } };
  const status = { textContent: '' };
  const error = { textContent: '' };
  let navigated = false;
  await observePod(session, store, status, error, () => { navigated = true; })();
  assert.equal(navigated, false);
  assert.match(error.textContent, /Unable to check your storage/);
});

test('a missing tracker container opens registration', async () => {
  const { observePod } = await import('../src/account/pod.mjs');
  const { store } = fixture([]);
  const session = { isActive: true, webId, events: { on() {} } };
  let navigated = false;
  await observePod(session, store, { textContent: '' }, { textContent: '' }, () => { navigated = true; })();
  assert.equal(navigated, true);
});

test('an in-flight Pod check cannot redirect after logout', async () => {
  const { observePod } = await import('../src/account/pod.mjs');
  const { store } = fixture([]);
  const handlers = {};
  const session = { isActive: true, webId, events: { on(event, handler) { handlers[event] = handler; } } };
  const status = { textContent: '' };
  const error = { textContent: '' };
  let navigated = false;
  const pending = observePod(session, store, status, error, () => { navigated = true; })();
  session.isActive = false;
  await handlers.logout();
  await pending;
  assert.equal(navigated, false);
});
