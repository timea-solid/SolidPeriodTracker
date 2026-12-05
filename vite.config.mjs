import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [{
    name: 'app-version',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
        if (typeof version !== 'string' || !version) {
          throw new Error('package.json must contain an application version');
        }
        return html.replaceAll('%APP_VERSION%', () => version);
      }
    }
  }],
  build: {
    rollupOptions: {
      input: {
        index: resolve('index.html'),
        home: resolve('home/index.html'),
        registration: resolve('registrationIntro/index.html'),
        dashboard: resolve('accountData/dashboard.html'),
        edit: resolve('accountData/editData.html'),
        mood: resolve('accountData/moodLogs.html'),
        statistics: resolve('accountData/statistics.html'),
        registrationPrototype: resolve('newAccount/registrationIntro.html')
      }
    }
  }
});
