const test = require('node:test');
const assert = require('node:assert/strict');

test('calendar grids include adjacent days and handle leap years', async () => {
  const { calendarDays } = await import('../src/calendar/calendar.mjs');
  const days = calendarDays(2024, 2);

  assert.equal(days[0].date, '2024-01-29');
  assert.equal(days.at(-1).date, '2024-03-03');
  assert.equal(days.filter((day) => day.currentMonth).length, 29);
  assert.equal(days.find((day) => day.date === '2024-02-29').currentMonth, true);
});

test('calendar grids start on Monday even when the month starts on Sunday', async () => {
  const { calendarDays } = await import('../src/calendar/calendar.mjs');
  const days = calendarDays(2023, 10);

  assert.equal(days[0].date, '2023-09-25');
  assert.equal(days.at(-1).date, '2023-11-05');
  assert.equal(days.length % 7, 0);
});

test('either calendar moves the consecutive pair and Today resets it', async () => {
  class Element {
    children = [];
    classList = { add() {} };
    handlers = {};

    append(child) { this.children.push(child); }
    replaceChildren(child) { this.children = [child]; }
    addEventListener(event, handler) { this.handlers[event] = handler; }
  }

  const originalDate = global.Date;
  const originalDocument = global.document;
  const containers = {
    'current-calendar': new Element(),
    'next-calendar': new Element()
  };
  global.Date = class extends originalDate {
    constructor(...args) {
      if (args.length === 0) super(2024, 11, 15, 12);
      else super(...args);
    }
  };
  global.document = {
    createElement() { return new Element(); },
    getElementById(id) { return containers[id]; }
  };

  try {
    await import('../src/calendar/calendar.js');
    const heading = (side) => containers[side].children[0].children[0];
    const month = (year, index) => new originalDate(year, index, 1)
      .toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const expectMonths = (left, right) => {
      assert.equal(heading('current-calendar').children[0].textContent, left);
      assert.equal(heading('next-calendar').children[0].textContent, right);
    };
    const click = (side, label) => {
      const button = heading(side).children.find((child) => child.textContent === label);
      assert.ok(button, `${side}: missing ${label}`);
      button.handlers.click();
    };

    expectMonths(month(2024, 11), month(2025, 0));
    click('current-calendar', 'Next month');
    expectMonths(month(2025, 0), month(2025, 1));
    click('next-calendar', 'Next month');
    expectMonths(month(2025, 1), month(2025, 2));
    click('current-calendar', 'Previous month');
    expectMonths(month(2025, 0), month(2025, 1));
    click('next-calendar', 'Previous month');
    expectMonths(month(2024, 11), month(2025, 0));
    click('current-calendar', 'Previous month');
    click('next-calendar', 'Today');
    expectMonths(month(2024, 11), month(2025, 0));
  } finally {
    global.Date = originalDate;
    if (originalDocument === undefined) delete global.document;
    else global.document = originalDocument;
  }
});
