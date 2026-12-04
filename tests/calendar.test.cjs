const test = require('node:test');
const assert = require('node:assert/strict');

test('calendar grids include adjacent days and handle leap years', async () => {
  const { calendarDays } = await import('../src/calendar.mjs');
  const days = calendarDays(2024, 2);

  assert.equal(days[0].date, '2024-01-29');
  assert.equal(days.at(-1).date, '2024-03-03');
  assert.equal(days.filter((day) => day.currentMonth).length, 29);
  assert.equal(days.find((day) => day.date === '2024-02-29').currentMonth, true);
});

test('calendar grids start on Monday even when the month starts on Sunday', async () => {
  const { calendarDays } = await import('../src/calendar.mjs');
  const days = calendarDays(2023, 10);

  assert.equal(days[0].date, '2023-09-25');
  assert.equal(days.at(-1).date, '2023-11-05');
  assert.equal(days.length % 7, 0);
});
