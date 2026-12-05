import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

function isRecord (value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

await test('the application and lockfile do not depend on Inrupt packages', () => {
  const manifest: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const lock: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'))
  assert.ok(isRecord(manifest))
  assert.ok(isRecord(lock) && isRecord(lock.packages))
  for (const key of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    assert.ok(manifest[key] === undefined || isRecord(manifest[key]), `invalid ${key}`)
  }
  const dependencies = {
    ...(isRecord(manifest.dependencies) ? manifest.dependencies : {}),
    ...(isRecord(manifest.devDependencies) ? manifest.devDependencies : {}),
    ...(isRecord(manifest.optionalDependencies) ? manifest.optionalDependencies : {})
  }
  const forbidden: string[] = []

  for (const [name, version] of Object.entries(dependencies)) {
    if (name.startsWith('@inrupt/') || String(version).includes('@inrupt/')) {
      forbidden.push(`package.json: ${name}`)
    }
  }

  for (const [location, entry] of Object.entries(lock.packages)) {
    assert.ok(isRecord(entry), `invalid lockfile entry: ${location}`)
    if (location.includes('node_modules/@inrupt/') ||
        (typeof entry.name === 'string' && entry.name.startsWith('@inrupt/')) ||
        (typeof entry.resolved === 'string' && entry.resolved.includes('/@inrupt/'))) {
      forbidden.push(`package-lock.json: ${location}`)
    }
  }

  function checkSources (directory: string): void {
    if (!fs.existsSync(directory)) return
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        checkSources(file)
      } else if (/\.(html|[cm]?js|ts|tsx)$/.test(entry.name) &&
                 fs.readFileSync(file, 'utf8').includes('@inrupt/')) {
        forbidden.push(path.relative(root, file))
      }
    }
  }

  for (const directory of ['pages', 'components', 'hooks', 'src', 'accountData', 'newAccount', 'home', 'registrationIntro']) {
    checkSources(path.join(root, directory))
  }
  for (const file of ['index.html', 'utils.ts', 'vite.config.ts']) {
    if (fs.existsSync(path.join(root, file)) &&
        fs.readFileSync(path.join(root, file), 'utf8').includes('@inrupt/')) {
      forbidden.push(file)
    }
  }

  assert.deepEqual(forbidden, [])
})
