const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pages = [
  'index.html',
  'home/index.html',
  'registrationIntro/index.html',
  'accountData/dashboard.html',
  'accountData/editData.html',
  'accountData/moodLogs.html',
  'accountData/statistics.html',
  'newAccount/registrationIntro.html'
];

test('existing screens use SolidOS and their local links resolve', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /<solid-ui-provider>/, page);
    assert.match(html, /<solid-ui-account>/, page);
    for (const match of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const target = match[1].endsWith('/') ? `${match[1]}index.html` : match[1];
      assert.ok(
        fs.existsSync(path.join(root, target)) || fs.existsSync(path.join(root, 'public', target)),
        `${page}: missing ${match[1]}`
      );
    }
  }
});

test('every page has the same navigation below its header and uses the app icon', () => {
  const destinations = [
    '/',
    '/registrationIntro/',
    '/accountData/dashboard.html',
    '/accountData/editData.html',
    '/accountData/moodLogs.html',
    '/accountData/statistics.html'
  ];

  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const nav = html.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/);
    assert.ok(nav, `${page}: missing main navigation`);
    assert.match(html, /<\/header>\s*<nav\b/, `${page}: navigation must follow header`);
    for (const destination of destinations) {
      assert.ok(nav[1].includes(`href="${destination}"`), `${page}: missing ${destination}`);
    }
    assert.match(html, /<img\b[^>]*src="\/images\/blood\.png"/, page);
    assert.doesNotMatch(html, /solid-emblem\.svg/, page);
    assert.match(html, /data-session-status[^>]*aria-live="polite"/, page);
    assert.match(html, /data-session-error[^>]*role="alert"/, page);
  }
});

test('welcome page and registration prototype retain their available behavior', () => {
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const registration = fs.readFileSync(path.join(root, 'newAccount/registrationIntro.html'), 'utf8');
  assert.match(home, /<solid-ui-account>/);
  assert.match(home, /data-pod-status[^>]*aria-live="polite"/);
  assert.match(home, /data-pod-error[^>]*role="alert"/);
  assert.match(home, /https:\/\/solidproject\.org\/users\/get-a-pod/);
  assert.match(registration, /id="periodStart"/);
  assert.match(registration, /id="periodEnd"/);
  assert.match(registration, /<button\b[^>]*id="newuser-button"[^>]*disabled/);
  assert.match(registration, /No data will be saved/);
});
