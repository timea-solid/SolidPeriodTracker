const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('the application and lockfile do not depend on Inrupt packages', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json')));
  const dependencies = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.optionalDependencies
  };
  const forbidden = [];

  for (const [name, version] of Object.entries(dependencies)) {
    if (name.startsWith('@inrupt/') || String(version).includes('@inrupt/')) {
      forbidden.push(`package.json: ${name}`);
    }
  }

  for (const [location, entry] of Object.entries(lock.packages || {})) {
    if (location.includes('node_modules/@inrupt/') ||
        entry.name?.startsWith('@inrupt/') ||
        entry.resolved?.includes('/@inrupt/')) {
      forbidden.push(`package-lock.json: ${location}`);
    }
  }

  function checkSources(directory) {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        checkSources(file);
      } else if (/\.(html|[cm]?js|ts|tsx)$/.test(entry.name) &&
                 fs.readFileSync(file, 'utf8').includes('@inrupt/')) {
        forbidden.push(path.relative(root, file));
      }
    }
  }

  for (const directory of ['pages', 'components', 'hooks', 'src', 'accountData', 'newAccount', 'home', 'registrationIntro']) {
    checkSources(path.join(root, directory));
  }
  for (const file of ['index.html', 'utils.ts', 'vite.config.mjs']) {
    if (fs.existsSync(path.join(root, file)) &&
        fs.readFileSync(path.join(root, file), 'utf8').includes('@inrupt/')) {
      forbidden.push(file);
    }
  }

  assert.deepEqual(forbidden, []);
});
