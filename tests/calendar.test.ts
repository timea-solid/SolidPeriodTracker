import test from 'node:test'
import assert from 'node:assert/strict'

await test('calendar grids include adjacent days and handle leap years', async () => {
  const { calendarDays } = await import('../src/calendar/days.ts')
  const days = calendarDays(2024, 2)

  assert.equal(days[0].date, '2024-01-29')
  assert.equal(days.at(-1)?.date, '2024-03-03')
  assert.equal(days.filter((day) => day.currentMonth).length, 29)
  assert.equal(days.find((day) => day.date === '2024-02-29')?.currentMonth, true)
})

await test('calendar grids start on Monday even when the month starts on Sunday', async () => {
  const { calendarDays } = await import('../src/calendar/days.ts')
  const days = calendarDays(2023, 10)

  assert.equal(days[0].date, '2023-09-25')
  assert.equal(days.at(-1)?.date, '2023-11-05')
  assert.equal(days.length % 7, 0)
})

await test('UTC date arithmetic preserves entered years below 100', async () => {
  const { calendarDays, parseCycleInputs, periodKind } = await import('../src/calendar/days.ts')
  const days = calendarDays(99, 12)
  assert.equal(days.find((day) => day.currentMonth)?.date, '0099-12-01')
  const cycle = parseCycleInputs('0099-12-31', '28', '2', '0100-02-01')
  assert.equal(periodKind('0100-01-01', cycle), 'period')
  assert.equal(periodKind('0100-01-28', cycle), 'predicted')
})

await test('period previews include exact durations, future cycles and UTC boundaries', async () => {
  const { parseCycleInputs, periodKind } = await import('../src/calendar/days.ts')
  const cycle = parseCycleInputs('2024-12-30', '28', '4', '2025-03-01')
  for (const date of ['2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02']) {
    assert.equal(periodKind(date, cycle), 'period', date)
  }
  for (const date of ['2024-12-29', '2025-01-03', '2025-01-26', '2025-01-31']) {
    assert.equal(periodKind(date, cycle), null, date)
  }
  for (const date of ['2025-01-27', '2025-01-30', '2025-02-24']) {
    assert.equal(periodKind(date, cycle), 'predicted', date)
  }
  const leap = parseCycleInputs('2024-02-28', '28', '3', '2024-03-01')
  assert.equal(periodKind('2024-02-29', leap), 'period')
  assert.equal(periodKind('2024-03-01', leap), 'period')
  assert.equal(periodKind('2024-03-02', leap), null)
  const continuous = parseCycleInputs('2024-02-28', '2', '2', '2024-03-01')
  assert.equal(periodKind('2024-02-29', continuous), 'period')
  assert.equal(periodKind('2024-03-01', continuous), 'predicted')
})

await test('phase estimates use inclusive windows, recur and never precede the entered start', async () => {
  const { parseCycleInputs, cycleDayKind } = await import('../src/calendar/days.ts')
  const cycle = parseCycleInputs('2024-11-30', '28', '4', '2024-12-15')
  for (const date of ['2024-11-29', '2024-12-08', '2024-12-15', '2024-12-20']) {
    assert.equal(cycleDayKind(date, cycle), null, date)
  }
  assert.equal(cycleDayKind('2024-12-01', cycle), 'period')
  for (const date of ['2024-12-09', '2024-12-10', '2024-12-11', '2024-12-12', '2024-12-13']) {
    assert.equal(cycleDayKind(date, cycle), 'fertile', date)
  }
  assert.equal(cycleDayKind('2024-12-14', cycle), 'ovulation')
  for (const date of ['2024-12-21', '2024-12-22', '2024-12-23', '2024-12-24', '2024-12-25', '2024-12-26', '2024-12-27']) {
    assert.equal(cycleDayKind(date, cycle), 'pms', date)
  }
  assert.equal(cycleDayKind('2024-12-28', cycle), 'predicted')
  assert.equal(cycleDayKind('2025-01-06', cycle), 'fertile')
  assert.equal(cycleDayKind('2025-01-11', cycle), 'ovulation')
  assert.equal(cycleDayKind('2025-01-18', cycle), 'pms')
  assert.equal(cycleDayKind('2025-01-25', cycle), 'predicted')
})

await test('phase estimates handle leap days, period precedence and short cycles', async () => {
  const { parseCycleInputs, cycleDayKind, calendarDays } = await import('../src/calendar/days.ts')
  const leap = parseCycleInputs('2024-01-31', '28', '3', '2024-03-01')
  assert.equal(cycleDayKind('2024-02-08', leap), null)
  assert.equal(cycleDayKind('2024-02-09', leap), 'fertile')
  assert.equal(cycleDayKind('2024-02-14', leap), 'ovulation')
  assert.equal(cycleDayKind('2024-02-21', leap), 'pms')
  assert.equal(cycleDayKind('2024-02-27', leap), 'pms')
  assert.equal(cycleDayKind('2024-02-28', leap), 'predicted')
  assert.equal(cycleDayKind('2024-02-29', leap), 'predicted')
  assert.equal(cycleDayKind('2024-03-01', leap), 'predicted')
  const overlap = parseCycleInputs('2024-11-30', '28', '22', '2024-12-15')
  for (const date of ['2024-12-09', '2024-12-14', '2024-12-21']) {
    assert.equal(cycleDayKind(date, overlap), 'period', date)
  }
  assert.equal(cycleDayKind('2025-01-11', overlap), 'predicted')
  const short = parseCycleInputs('2024-01-01', '14', '2', '2024-03-01')
  assert.equal(cycleDayKind('2024-01-03', short), null)
  assert.equal(cycleDayKind('2024-01-08', short), 'pms')
  assert.equal(cycleDayKind('2024-01-14', short), 'pms')
  assert.equal(cycleDayKind('2024-01-15', short), 'predicted')
  for (const { date } of calendarDays(2024, 1)) {
    assert.notEqual(cycleDayKind(date, short), 'ovulation', date)
    assert.notEqual(cycleDayKind(date, short), 'fertile', date)
  }
  const justAboveLimit = parseCycleInputs('2024-01-01', '15', '1', '2024-03-01')
  assert.equal(cycleDayKind('2024-01-02', justAboveLimit), 'ovulation')
  assert.equal(cycleDayKind('2024-01-11', justAboveLimit), 'pms')
  for (const date of ['2024-01-12', '2024-01-13', '2024-01-14', '2024-01-15']) {
    assert.equal(cycleDayKind(date, justAboveLimit), 'fertile', 'fertile estimates override PMS when a short-cycle window crosses the next period')
  }
  assert.equal(cycleDayKind('2024-01-16', justAboveLimit), 'predicted')
  assert.equal(cycleDayKind('2024-01-17', justAboveLimit), 'ovulation')
  const continuous = parseCycleInputs('2024-01-01', '2', '2', '2024-03-01')
  assert.equal(cycleDayKind('2024-01-02', continuous), 'period')
  assert.equal(cycleDayKind('2024-01-03', continuous), 'predicted')
})

await test('preview validation rejects invalid dates and lengths explicitly', async () => {
  const { parseCycleInputs } = await import('../src/calendar/days.ts')
  for (const date of ['', 'invalid', '2024-02-30', '2024-2-01', '2025-01-01']) {
    assert.throws(() => parseCycleInputs(date, '28', '4', '2024-12-15'), /start date/i, date)
  }
  for (const length of ['', '0', '-1', '1.5', 'NaN', 'Infinity', '9007199254740992']) {
    assert.throws(() => parseCycleInputs('2024-12-01', length, '1', '2024-12-15'), /cycle length/i, length)
    assert.throws(() => parseCycleInputs('2024-12-01', '28', length, '2024-12-15'), /period duration/i, length)
  }
  assert.throws(() => parseCycleInputs('2024-12-01', '3', '4', '2024-12-15'), /no greater than/i)
  assert.doesNotThrow(() => parseCycleInputs('2024-12-15', '28', '4', '2024-12-15'))
})

await test('single-month navigation and submitted previews work independently of account state', async () => {
  class Element {
    constructor (public tagName = '') {}

    children: Element[] = []
    textContent = ''
    className = ''
    type = ''
    value = ''
    get valueAsNumber () { return this.value === '' ? NaN : Number(this.value) }
    attributes: Record<string, string> = {}
    classes = new Set<string>()
    classList = { add: (name: string) => this.classes.add(name) }
    handlers: Record<string, (event: { preventDefault: () => void }) => void> = {}

    append (child: Element) { this.children.push(child) }
    replaceChildren (child: Element) { this.children = [child] }
    setAttribute (name: string, value: string) { this.attributes[name] = value }
    addEventListener (event: string, handler: (event: { preventDefault: () => void }) => void) { this.handlers[event] = handler }
  }

  const OriginalDate = global.Date
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const containers: Record<string, Element> = {
    'current-calendar': new Element(),
    'cycle-form': new Element(),
    'period-start': new Element(),
    'cycle-length': new Element(),
    'period-duration': new Element(),
    'cycle-length-decrease': new Element(),
    'cycle-length-increase': new Element(),
    'period-duration-decrease': new Element(),
    'period-duration-increase': new Element(),
    'cycle-error': new Element(),
    'cycle-status': new Element()
  }
  class FixedDate extends OriginalDate {
    constructor (year?: number, month?: number, day?: number) {
      if (year === undefined) super(OriginalDate.UTC(2024, 11, 15, 12))
      else if (month !== undefined) super(year, month, day ?? 1)
      else super(year)
    }
  }
  Object.defineProperty(globalThis, 'Date', { value: FixedDate, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    writable: true,
    value: {
      createElement (name: string) { return new Element(name) },
      createElementNS (_namespace: string, name: string) { return new Element(name) },
      querySelector (selector: string) { return containers[selector.slice(1)] }
    }
  })

  try {
    await import('../src/calendar/calendar.ts')
    const heading = () => containers['current-calendar'].children[0].children[0]
    const month = (year: number, index: number) => new OriginalDate(year, index, 1)
      .toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    const expectMonth = (title: string) => assert.equal(heading().children[1].textContent, title)
    const click = (label: string) => {
      const button = heading().children.find((child) => child.attributes['aria-label'] === label || child.textContent === label)
      assert.ok(button, `missing ${label}`)
      button.handlers.click({ preventDefault () {} })
    }
    const submit = () => containers['cycle-form'].handlers.submit({ preventDefault () {} })
    const step = (id: string, action: string) => containers[`${id}-${action}`].handlers.click({ preventDefault () {} })
    const markedDates = () => containers['current-calendar'].children[0].children[2].children
      .filter((day) => day.classes.has('calendar-day--period') || day.classes.has('calendar-day--predicted'))
      .map((day) => day.attributes['data-date'])
    const datesWithClass = (kind: string) => containers['current-calendar'].children[0].children[2].children
      .filter((day) => day.classes.has(`calendar-day--${kind}`))
      .map((day) => day.attributes['data-date'])
    const dateLabel = (date: string) => containers['current-calendar'].children[0].children[2].children
      .find((day) => day.attributes['data-date'] === date)?.attributes['aria-label']

    expectMonth(month(2024, 11))
    for (const label of ['Previous month', 'Next month']) {
      const button = heading().children.find((child) => child.attributes['aria-label'] === label)
      assert.ok(button)
      const icon = button.children.find((child) => child.tagName === 'svg')
      assert.ok(icon, `${label}: use a vector icon rather than a baseline-aligned text glyph`)
      assert.equal(icon.attributes['aria-hidden'], 'true')
      const [x, y, width, height] = icon.attributes.viewBox.split(' ').map(Number)
      const points = icon.children[0].attributes.points.split(' ').map(Number)
      const xs = points.filter((_, index) => index % 2 === 0)
      const ys = points.filter((_, index) => index % 2 === 1)
      assert.equal((Math.min(...xs) + Math.max(...xs)) / 2, x + width / 2, `${label}: centered horizontally in the icon viewport`)
      assert.equal((Math.min(...ys) + Math.max(...ys)) / 2, y + height / 2, `${label}: centered vertically in the icon viewport`)
    }
    assert.deepEqual(markedDates(), [])
    for (const kind of ['fertile', 'ovulation', 'pms']) assert.deepEqual(datesWithClass(kind), [])
    click('Next month')
    expectMonth(month(2025, 0))
    click('Previous month')
    expectMonth(month(2024, 11))
    click('Previous month')
    click('Today')
    expectMonth(month(2024, 11))

    containers['cycle-length'].value = '28'
    containers['period-duration'].value = '4'
    for (const [id, initial] of [['cycle-length', 28], ['period-duration', 4]] as const) {
      step(id, 'increase')
      assert.equal(containers[id].value, String(initial + 1))
      step(id, 'decrease')
      assert.equal(containers[id].value, String(initial))
      const other = id === 'cycle-length' ? 'period-duration' : 'cycle-length'
      assert.equal(containers[other].value, other === 'cycle-length' ? '28' : '4')
      containers[id].value = '1'
      step(id, 'decrease')
      assert.equal(containers[id].value, '1', 'minus does not go below one day')
      for (const invalid of ['', '0', '-1', '1.5', '9007199254740992']) {
        containers[id].value = invalid
        step(id, 'increase')
        assert.equal(containers[id].value, invalid, 'invalid values are not silently replaced')
        assert.match(containers['cycle-error'].textContent, /positive whole number/i)
      }
      containers[id].value = String(Number.MAX_SAFE_INTEGER)
      step(id, 'increase')
      assert.equal(containers[id].value, String(Number.MAX_SAFE_INTEGER))
      assert.notEqual(containers['cycle-error'].textContent, '', 'unsafe increments are reported')
      containers[id].value = String(initial)
    }
    assert.deepEqual(markedDates(), [], 'step buttons do not submit')

    containers['period-start'].value = '2024-11-30'
    containers['cycle-length'].value = '28'
    containers['period-duration'].value = '4'
    assert.deepEqual(markedDates(), [], 'editing does not submit')
    submit()
    expectMonth(month(2024, 11))
    assert.deepEqual(markedDates(), ['2024-12-01', '2024-12-02', '2024-12-03', '2024-12-28', '2024-12-29', '2024-12-30', '2024-12-31'])
    assert.deepEqual(datesWithClass('fertile'), ['2024-12-09', '2024-12-10', '2024-12-11', '2024-12-12', '2024-12-13'])
    assert.deepEqual(datesWithClass('ovulation'), ['2024-12-14'])
    assert.deepEqual(datesWithClass('pms'), ['2024-12-21', '2024-12-22', '2024-12-23', '2024-12-24', '2024-12-25', '2024-12-26', '2024-12-27'])
    assert.equal(dateLabel('2024-12-09'), '2024-12-09: Estimated fertile window')
    assert.equal(dateLabel('2024-12-14'), '2024-12-14: Estimated ovulation')
    assert.equal(dateLabel('2024-12-21'), '2024-12-21: Estimated PMS')
    click('Previous month')
    expectMonth(month(2024, 10))
    assert.deepEqual(markedDates(), ['2024-11-30'])
    click('Next month')
    assert.deepEqual(markedDates(), ['2024-12-01', '2024-12-02', '2024-12-03', '2024-12-28', '2024-12-29', '2024-12-30', '2024-12-31'])
    containers['period-duration'].value = '2'
    click('Today')
    assert.equal(markedDates().length, 7, 'unsubmitted edits do not change the preview')
    submit()
    expectMonth(month(2024, 11))
    assert.deepEqual(markedDates(), ['2024-12-01', '2024-12-28', '2024-12-29'])
    containers['period-start'].value = '2024-12-16'
    submit()
    assert.match(containers['cycle-error'].textContent, /start date/i)
    assert.deepEqual(markedDates(), ['2024-12-01', '2024-12-28', '2024-12-29'], 'invalid input preserves the preview')
    containers['period-start'].value = '2024-12-15'
    submit()
    assert.equal(containers['cycle-error'].textContent, '')
    expectMonth(month(2025, 0))
    assert.deepEqual(markedDates(), ['2025-01-12', '2025-01-13'], 'December submissions open January of the following year')
    click('Previous month')
    assert.deepEqual(markedDates(), ['2024-12-15', '2024-12-16'])
    click('Next month')
    assert.equal(containers['cycle-status'].textContent, '', 'valid predictions do not display a cycle summary')
    step('period-duration', 'increase')
    assert.equal(containers['period-duration'].value, '3')
    assert.deepEqual(markedDates(), ['2025-01-12', '2025-01-13'], 'stepping does not replace the submitted prediction')
    submit()
    expectMonth(month(2025, 0))
    assert.deepEqual(markedDates(), ['2025-01-12', '2025-01-13', '2025-01-14'])
    containers['period-start'].value = '2024-01-31'
    submit()
    expectMonth(month(2024, 1))
    assert.deepEqual(markedDates(), ['2024-02-01', '2024-02-02', '2024-02-28', '2024-02-29'], 'a month-end start opens February, not March')
    assert.deepEqual(datesWithClass('ovulation'), ['2024-02-14'])
    containers['cycle-length'].value = '30'
    assert.deepEqual(datesWithClass('ovulation'), ['2024-02-14'], 'unsubmitted edits preserve phase estimates')
    submit()
    assert.deepEqual(datesWithClass('ovulation'), ['2024-02-16'], 'resubmission replaces old phase estimates')
    containers['cycle-length'].value = '14'
    submit()
    assert.deepEqual(datesWithClass('ovulation'), [])
    assert.deepEqual(datesWithClass('fertile'), [])
    assert.ok(datesWithClass('pms').length > 0)
    assert.match(containers['cycle-status'].textContent, /unavailable for cycles of 14 days or less/)
    assert.doesNotMatch(containers['cycle-status'].textContent, /Showing a/)
    containers['cycle-length'].value = '28'
    submit()
    assert.deepEqual(datesWithClass('ovulation'), ['2024-02-14'])
    assert.equal(containers['cycle-status'].textContent, '', 'a supported cycle clears the previous warning without showing a summary')
  } finally {
    global.Date = OriginalDate
    if (originalDocument === undefined) Reflect.deleteProperty(globalThis, 'document')
    else Object.defineProperty(globalThis, 'document', originalDocument)
  }
})

await test('calendar reports missing elements explicitly', async () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  try {
    for (const missing of ['current-calendar', 'cycle-form']) {
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: { querySelector: (selector: string) => selector === `#${missing}` ? null : {} }
      })
      const modulePath = `../src/calendar/calendar.ts?missing=${missing}`
      await assert.rejects(import(modulePath), new RegExp(`Missing calendar element: ${missing}`))
    }
  } finally {
    if (originalDocument === undefined) Reflect.deleteProperty(globalThis, 'document')
    else Object.defineProperty(globalThis, 'document', originalDocument)
  }
})
