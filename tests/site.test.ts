import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const appRoot = path.join(root, 'src')
const pages = [
  'index.html',
  'home/index.html',
  'registration/index.html',
  'calendar/index.html',
  'period-data/index.html',
  'mood/index.html',
  'statistics/index.html',
  'registration/prototype.html'
]

await test('feature folders contain the screens and the Pod redirect targets registration', () => {
  for (const page of pages) {
    assert.ok(fs.existsSync(path.join(appRoot, page)), `missing src/${page}`)
  }
  const main = fs.readFileSync(path.join(root, 'src/shared/main.ts'), 'utf8')
  assert.match(main, /window\.location\.assign\('\/registration\/'\)/)
})

await test('existing screens use SolidOS and their local links resolve', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    assert.match(html, /<solid-ui-provider>/, page)
    assert.match(html, /<solid-ui-account>/, page)
    for (const match of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const target = match[1].endsWith('/') ? `${match[1]}index.html` : match[1]
      assert.ok(
        fs.existsSync(path.join(appRoot, target)) || fs.existsSync(path.join(root, 'public', target)),
        `${page}: missing ${match[1]}`
      )
    }
  }
})

await test('every page has the same navigation below its header and uses the app icon', () => {
  const destinations = [
    '/',
    '/registration/',
    '/calendar/',
    '/period-data/',
    '/mood/',
    '/statistics/'
  ]

  for (const page of pages) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    const nav = html.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)
    assert.ok(nav, `${page}: missing main navigation`)
    assert.match(html, /<\/header>\s*<nav\b/, `${page}: navigation must follow header`)
    for (const destination of destinations) {
      assert.ok(nav[1].includes(`href="${destination}"`), `${page}: missing ${destination}`)
    }
    assert.match(html, /<img\b[^>]*src="\/images\/blood\.png"/, page)
    assert.doesNotMatch(html, /solid-emblem\.svg/, page)
    assert.match(html, /data-session-status[^>]*aria-live="polite"/, page)
    assert.match(html, /data-session-error[^>]*role="alert"/, page)
  }
})

await test('welcome page and registration prototype retain their available behavior', () => {
  const home = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8')
  const registration = fs.readFileSync(path.join(appRoot, 'registration/prototype.html'), 'utf8')
  assert.match(home, /<solid-ui-account>/)
  assert.match(home, /data-pod-status[^>]*aria-live="polite"/)
  assert.match(home, /data-pod-error[^>]*role="alert"/)
  assert.match(home, /https:\/\/solidproject\.org\/users\/get-a-pod/)
  assert.match(registration, /id="periodStart"/)
  assert.match(registration, /id="periodEnd"/)
  assert.match(registration, /<button\b[^>]*id="newuser-button"[^>]*disabled/)
  assert.match(registration, /No data will be saved/)
})

await test('dashboard keeps both calendar containers together', () => {
  const dashboard = fs.readFileSync(path.join(appRoot, 'calendar/index.html'), 'utf8')
  assert.match(dashboard, /<div class="calendars">\s*<div id="current-calendar"><\/div>\s*<div id="next-calendar"><\/div>\s*<\/div>/)
})

await test('pages load styles before rendering and give each app image an initial size', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1]
    assert.ok(head, `${page}: missing head`)
    assert.match(head, /<link rel="stylesheet" href="\/shared\/app\.css">/, page)
    for (const [image] of html.matchAll(/<img\b[^>]*src="\/images\/blood\.png"[^>]*>/g)) {
      assert.match(image, /\bwidth="\d+"/, `${page}: image needs an initial width`)
      assert.match(image, /\bheight="\d+"/, `${page}: image needs an initial height`)
    }
  }
})

await test('account menu hover and selection use account-scoped theme colors', () => {
  const css = fs.readFileSync(path.join(appRoot, 'shared/app.css'), 'utf8')
  const accountStyles = css.match(/solid-ui-account\s*\{([^}]*)\}/)?.[1]
  assert.ok(accountStyles, 'missing account styles')
  assert.match(accountStyles, /--solid-ui-color-primary-hover:\s*[^;]+;/)
  assert.match(accountStyles, /--solid-ui-color-primary-selected:\s*[^;]+;/)
})

await test('each page presents its title in the eyebrow without an h1 element', () => {
  const titles = {
    'index.html': 'Get to know your cycle, at your own pace.',
    'home/index.html': 'Welcome home',
    'registration/index.html': 'Getting started',
    'calendar/index.html': 'Your calendar',
    'period-data/index.html': 'Period data',
    'mood/index.html': 'Your mood',
    'statistics/index.html': 'Statistics',
    'registration/prototype.html': 'Let\'s get started'
  }

  for (const [page, title] of Object.entries(titles)) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    assert.doesNotMatch(html, /<h1(?:\s|>)/i, page)
    const heading = html.match(/<p class="eyebrow" role="heading" aria-level="1">([^<]+)<\/p>/)
    assert.equal(heading?.[1], title, page)
  }
})

await test('every page includes the creator and project link without a copyright notice in its footer', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1]
    assert.ok(footer, `${page}: missing footer`)
    assert.equal([...footer.matchAll(/<p(?:\s|>)/g)].length, 1, `${page}: footer must use one paragraph`)
    assert.match(footer, /Created with .*❤️.* by <a href="https:\/\/timea\.solidcommunity\.net\/">Timea Turdean<\/a>/, page)
    assert.match(footer, /<a href="https:\/\/github\.com\/timea-solid\/SolidPeriodTracker">Source<\/a>/, page)
    assert.doesNotMatch(footer, /©|&copy;|&#169;|copyright/i, page)
  }
})

await test('every page renders the package version as a release notes link', async () => {
  const { createServer } = await import('vite')
  const manifest: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.ok(manifest && typeof manifest === 'object' && 'version' in manifest && typeof manifest.version === 'string')
  const { version } = manifest
  const server = await createServer({
    root: appRoot,
    configFile: path.join(root, 'vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent'
  })

  try {
    for (const page of pages) {
      const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
      const rendered = await server.transformIndexHtml(`/${page}`, html)
      const footer = rendered.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1]
      assert.ok(footer?.includes(`<a href="https://github.com/timea-solid/SolidPeriodTracker/releases" aria-label="Release notes for version ${version}">v${version}</a>`), page)
    }
  } finally {
    await server.close()
  }
})

await test('Vite serves each feature route and its local assets', async () => {
  const { createServer } = await import('vite')
  const server = await createServer({
    configFile: path.join(root, 'vite.config.ts'),
    server: { host: '127.0.0.1', port: 0, strictPort: true },
    logLevel: 'silent'
  })
  const get = (url: string, accept = '*/*') => new Promise<{
    status: number | undefined;
    type: string | undefined;
    body: string;
  }>((resolve, reject) => {
    http.get(url, { headers: { accept } }, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { body += chunk })
      response.on('end', () => resolve({ status: response.statusCode, type: response.headers['content-type'], body }))
    }).on('error', reject)
  })

  try {
    await server.listen()
    const address = server.httpServer?.address()
    assert.ok(address && typeof address !== 'string')
    const base = `http://127.0.0.1:${address.port}`
    for (const page of pages) {
      const route = page === 'index.html' ? '/' : `/${page.replace(/index\.html$/, '')}`
      const response = await get(`${base}${route}`)
      assert.equal(response.status, 200, route)
      const source = fs.readFileSync(path.join(appRoot, page), 'utf8')
      const title = source.match(/<title>[^<]+<\/title>/)?.[0]
      assert.ok(title, `${page}: missing title`)
      assert.ok(response.body.includes(title), `${route}: wrong page`)
      assert.match(response.body, /<solid-ui-provider>/, route)
      assert.doesNotMatch(response.body, /%APP_VERSION%/, route)
    }
    for (const [asset, type] of [
      ['/shared/app.css', 'text/css'],
      ['/shared/main.ts', 'javascript'],
      ['/calendar/calendar.css', 'text/css'],
      ['/calendar/calendar.ts', 'javascript'],
      ['/images/blood.png', 'image/png']
    ]) {
      const response = await get(`${base}${asset}`, type === 'text/css' ? 'text/css,*/*;q=0.1' : '*/*')
      assert.equal(response.status, 200, asset)
      assert.ok(response.type?.includes(type), `${asset}: unexpected content type ${response.type}`)
    }
  } finally {
    await server.close()
  }
})
