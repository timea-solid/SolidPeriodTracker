import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const appRoot = resolve(projectRoot, 'src')

export default defineConfig({
  root: appRoot,
  publicDir: resolve(projectRoot, 'public'),
  plugins: [{
    name: 'app-version',
    transformIndexHtml: {
      order: 'pre',
      handler (html) {
        const manifest: unknown = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
        if (!manifest || typeof manifest !== 'object' || !('version' in manifest) ||
            typeof manifest.version !== 'string' || !manifest.version) {
          throw new Error('package.json must contain an application version')
        }
        const { version } = manifest
        return html.replaceAll('%APP_VERSION%', () => version)
      }
    }
  }],
  build: {
    outDir: resolve(projectRoot, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(appRoot, 'index.html'),
        home: resolve(appRoot, 'home/index.html'),
        registration: resolve(appRoot, 'registration/index.html'),
        dashboard: resolve(appRoot, 'calendar/index.html'),
        edit: resolve(appRoot, 'period-data/index.html'),
        mood: resolve(appRoot, 'mood/index.html'),
        statistics: resolve(appRoot, 'statistics/index.html'),
        registrationPrototype: resolve(appRoot, 'registration/prototype.html')
      }
    }
  }
})
