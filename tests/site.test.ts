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
  'registration/prototype.html'
]

await test('feature folders contain the screens and the Pod redirect targets registration', () => {
  for (const page of pages) {
    assert.ok(fs.existsSync(path.join(appRoot, page)), `missing src/${page}`)
  }
  assert.equal(fs.existsSync(path.join(appRoot, 'statistics/index.html')), false, 'statistics page must be removed')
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
    '/mood/'
  ]

  for (const page of pages) {
    const html = fs.readFileSync(path.join(appRoot, page), 'utf8')
    const nav = html.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)
    assert.ok(nav, `${page}: missing main navigation`)
    assert.match(html, /<\/header>\s*<nav\b/, `${page}: navigation must follow header`)
    for (const destination of destinations) {
      assert.ok(nav[1].includes(`href="${destination}"`), `${page}: missing ${destination}`)
    }
    assert.match(nav[1], /<a href="\/calendar\/"(?: aria-current="page")?>Predict<\/a>/, `${page}: calendar route must be labelled Predict`)
    assert.doesNotMatch(html, /href="\/statistics(?:\/|")/, `${page}: statistics links must be removed`)
    assert.match(html, /<img\b[^>]*src="\/images\/blood\.png"/, page)
    assert.doesNotMatch(html, /solid-emblem\.svg/, page)
    if (page === 'index.html' || page === 'calendar/index.html') assert.doesNotMatch(html, /data-session-status/, page)
    else assert.match(html, /data-session-status[^>]*aria-live="polite"/, page)
    assert.match(html, /data-session-error[^>]*role="alert"/, page)
  }
})

await test('welcome page and registration prototype retain their available behavior', () => {
  const home = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8')
  const registration = fs.readFileSync(path.join(appRoot, 'registration/prototype.html'), 'utf8')
  assert.match(home, /<solid-ui-account>/)
  assert.match(home, /data-pod-status[^>]*aria-live="polite"/)
  assert.match(home, /data-pod-error[^>]*role="alert"/)
  const dataPosition = home.indexOf('YOUR DATA, YOUR CHOICE')
  assert.ok(/<p class="eyebrow section-title">YOUR DATA, YOUR CHOICE<\/p>/.test(home), 'data heading must use the shared section-title typography')
  assert.doesNotMatch(home, /<h2>Your cycle\. Your data\.<\/h2>/)
  const calculatorPosition = home.indexOf('id="cycle-form"')
  assert.ok(/<h2 class="eyebrow section-title prediction-title">TRY PREDICTIONS<\/h2>\s*<div class="calendars">/.test(home), 'prediction heading must be uppercase and use the same typography above the calculator')
  const accessPosition = home.indexOf('id="full-access-title"')
  assert.ok(dataPosition >= 0 && calculatorPosition > dataPosition && accessPosition > calculatorPosition, 'main-page order must be data explanation, calculator, then full access')
  const access = home.match(/<section class="account-note full-access"[^>]*>([\s\S]*?)<\/section>/)?.[1]
  assert.ok(access, 'main page needs a separate full-access section')
  assert.match(access, /<h2 id="full-access-title">For full access<\/h2>/)
  assert.match(access, /<p>Register to log your periods and moods\.<\/p>/)
  const hero = home.match(/<section class="hero">([\s\S]*?)<\/section>/)?.[1]
  assert.ok(hero)
  const getStarted = hero.match(/<a class="primary-link"[^>]*>[\s\S]*?<\/a>/)?.[0]
  assert.ok(getStarted)
  assert.ok(access.includes(getStarted), 'full access must use the same Get started action as the hero')
  assert.doesNotMatch(access, /<a[^>]*>Register<\/a>/)
  assert.doesNotMatch(access, /data-session-status/)
  assert.doesNotMatch(access, /solidproject\.org\/users\/get-a-pod/)
  assert.match(access, /data-session-error/)
  assert.match(access, /data-pod-status/)
  assert.match(access, /data-pod-error/)
  assert.doesNotMatch(home, /<h2>Your account<\/h2>/)
  assert.match(registration, /id="periodStart"/)
  assert.match(registration, /id="periodEnd"/)
  assert.match(registration, /<button\b[^>]*id="newuser-button"[^>]*disabled/)
  assert.match(registration, /No data will be saved/)
})

await test('welcome and Predict pages offer the same temporary calculator and single-month view', () => {
  for (const page of ['index.html', 'calendar/index.html']) {
    const dashboard = fs.readFileSync(path.join(appRoot, page), 'utf8')
    assert.match(dashboard, /<link rel="stylesheet" href="(?:\/calendar\/|\.\/)calendar\.css">/, page)
    assert.match(dashboard, /<script type="module" src="(?:\/calendar\/|\.\/)calendar\.ts"><\/script>/, page)
    assert.equal([...dashboard.matchAll(/id="cycle-form"/g)].length, 1, `${page}: exactly one calculator form`)
    assert.equal([...dashboard.matchAll(/id="current-calendar"/g)].length, 1, `${page}: exactly one calendar container`)
    assert.match(dashboard, /<form\b[^>]*id="cycle-form"/, page)
    assert.match(dashboard, /<input\b[^>]*id="period-start"[^>]*type="date"/, page)
    assert.match(dashboard, /<input\b[^>]*id="cycle-length"[^>]*type="number"/, page)
    assert.match(dashboard, /<input\b[^>]*id="period-duration"[^>]*type="number"/, page)
    assert.match(dashboard, />Predict cyle<\/button>/, page)
    assert.ok(/<button type="submit" class="primary-link">Predict cyle<\/button>/.test(dashboard), `${page}: prediction submit must use the shared Get started action style`)
    assert.doesNotMatch(dashboard, /id="next-calendar"/, page)
    assert.match(dashboard, /Your inputs are not saved anywhere/, page)
    assert.match(dashboard, /id="cycle-error"[^>]*role="alert"/, page)
    if (page === 'calendar/index.html') assert.match(dashboard, /Check your next periods free and safe\./)
    assert.match(dashboard, /<h2 id="cycle-title">Predict your period<\/h2>/, page)
    assert.match(dashboard, /<p class="calendar-description">Predictions<\/p>/, page)
    for (const [kind, label] of [['fertile', 'Fertile window'], ['ovulation', 'Ovulation'], ['pms', 'PMS']]) {
      assert.ok(dashboard.includes(`class="legend-dot legend-dot--${kind}" aria-hidden="true"></i>${label}</span>`), page)
    }
    assert.match(dashboard, /14 days before/, page)
    assert.match(dashboard, /5 days before/, page)
    assert.match(dashboard, /7 days before/, page)
    assert.match(dashboard, /cannot confirm ovulation/, page)
    assert.match(dashboard, /Do not use these estimates for contraception/, page)
    for (const [id, label] of [['cycle-length', 'Cycle length'], ['period-duration', 'Period duration']]) {
      assert.ok(dashboard.includes(`<label for="${id}">${label}</label>`), page)
      assert.ok(dashboard.includes(`<small id="${id}-unit">days</small>`), page)
      for (const action of ['decrease', 'increase']) {
        assert.match(dashboard, new RegExp(`<button id="${id}-${action}" type="button" aria-label="${action === 'decrease' ? 'Decrease' : 'Increase'} ${label.toLowerCase()}"`), page)
      }
    }
  }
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

await test('Vite serves remaining routes and assets and rejects removed statistics URLs', async () => {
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
    for (const route of ['/statistics', '/statistics/', '/statistics/index.html', '/missing-page/']) {
      const response = await get(`${base}${route}`, 'text/html')
      assert.equal(response.status, 404, `${route}: removed or unknown pages must not fall back to Home`)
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
