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

test('dashboard keeps both calendar containers together', () => {
  const dashboard = fs.readFileSync(path.join(root, 'accountData/dashboard.html'), 'utf8');
  assert.match(dashboard, /<div class="calendars">\s*<div id="current-calendar"><\/div>\s*<div id="next-calendar"><\/div>\s*<\/div>/);
});

test('pages load styles before rendering and give each app image an initial size', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
    assert.ok(head, `${page}: missing head`);
    assert.match(head, /<link rel="stylesheet" href="\/src\/app\.css">/, page);
    for (const [image] of html.matchAll(/<img\b[^>]*src="\/images\/blood\.png"[^>]*>/g)) {
      assert.match(image, /\bwidth="\d+"/, `${page}: image needs an initial width`);
      assert.match(image, /\bheight="\d+"/, `${page}: image needs an initial height`);
    }
  }
});

test('each page presents its title in the eyebrow without an h1 element', () => {
  const titles = {
    'index.html': 'Get to know your cycle, at your own pace.',
    'home/index.html': 'Welcome home',
    'registrationIntro/index.html': 'Getting started',
    'accountData/dashboard.html': 'Your calendar',
    'accountData/editData.html': 'Period data',
    'accountData/moodLogs.html': 'Your mood',
    'accountData/statistics.html': 'Statistics',
    'newAccount/registrationIntro.html': "Let's get started"
  };

  for (const [page, title] of Object.entries(titles)) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.doesNotMatch(html, /<h1(?:\s|>)/i, page);
    const heading = html.match(/<p class="eyebrow" role="heading" aria-level="1">([^<]+)<\/p>/);
    assert.equal(heading?.[1], title, page);
  }
});

test('every page includes the creator, project link and copyright in its footer', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(footer, `${page}: missing footer`);
    assert.equal([...footer.matchAll(/<p(?:\s|>)/g)].length, 1, `${page}: footer must use one paragraph`);
    assert.match(footer, /Created with .*❤️.* by <a href="https:\/\/timea\.solidcommunity\.net\/">Timea Turdean<\/a>/, page);
    assert.match(footer, /<a href="https:\/\/github\.com\/timea-solid\/SolidPeriodTracker">Source<\/a>/, page);
    assert.match(footer, /© 2026 Timea Turdean/, page);
  }
});

test('every page renders the package version as a release notes link', async () => {
  const { createServer } = await import('vite');
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const server = await createServer({
    root,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent'
  });

  try {
    for (const page of pages) {
      const html = fs.readFileSync(path.join(root, page), 'utf8');
      const rendered = await server.transformIndexHtml(`/${page}`, html);
      const footer = rendered.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
      assert.ok(footer?.includes(`<a href="https://github.com/timea-solid/SolidPeriodTracker/releases" aria-label="Release notes for version ${version}">v${version}</a>`), page);
    }
  } finally {
    await server.close();
  }
});
