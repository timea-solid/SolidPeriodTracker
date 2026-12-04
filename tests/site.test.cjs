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
