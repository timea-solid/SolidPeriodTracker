const test = require('node:test');
const assert = require('node:assert/strict');

test('session display follows restore, identity changes and logout', async () => {
  const { bindSession } = await import('../src/session.mjs');
  const handlers = {};
  const session = {
    isActive: true,
    webId: 'https://example.test/profile#me',
    events: { on(event, handler) { handlers[event] = handler; } }
  };
  const status = { textContent: '' };
  const error = { textContent: '' };
  await bindSession({ checkUser: async () => {} }, session, status, error);
  assert.equal(status.textContent, 'You are signed in with WebID: https://example.test/profile#me');

  session.webId = 'https://other.example.test/profile#me';
  handlers.sessionChange();
  assert.equal(status.textContent, 'You are signed in with WebID: https://other.example.test/profile#me');
  session.isActive = false;
  handlers.logout();
  assert.equal(status.textContent, 'You are not signed in.');
});

test('session restoration errors are visible without revealing exception details', async () => {
  const { bindSession } = await import('../src/session.mjs');
  const handlers = {};
  const status = { textContent: '' };
  const error = { textContent: '' };
  const session = { events: { on(event, handler) { handlers[event] = handler; } } };
  await bindSession({ checkUser: async () => { throw new Error('sensitive token'); } }, session, status, error);
  assert.equal(error.textContent, 'Unable to restore the Solid session. Please try signing in again.');

  session.isActive = true;
  session.webId = 'https://example.test/profile#me';
  handlers.login();
  assert.equal(error.textContent, '');
  assert.equal(status.textContent, 'You are signed in with WebID: https://example.test/profile#me');
});
