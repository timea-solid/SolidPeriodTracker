import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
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
