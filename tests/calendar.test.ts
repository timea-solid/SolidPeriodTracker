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

await test('either calendar moves the consecutive pair and Today resets it', async () => {
  class Element {
    children: Element[] = []
    textContent = ''
    className = ''
    type = ''
    classList = { add () {} }
    handlers: Record<string, () => void> = {}

    append (child: Element) { this.children.push(child) }
    replaceChildren (child: Element) { this.children = [child] }
    addEventListener (event: string, handler: () => void) { this.handlers[event] = handler }
  }

  const OriginalDate = global.Date
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const containers: Record<string, Element> = {
    'current-calendar': new Element(),
    'next-calendar': new Element()
  }
  class FixedDate extends OriginalDate {
    constructor (year?: number, month?: number, day?: number) {
      if (year === undefined) super(2024, 11, 15, 12)
      else if (month !== undefined) super(year, month, day ?? 1)
      else super(year)
    }
  }
  Object.defineProperty(globalThis, 'Date', { value: FixedDate, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    writable: true,
    value: {
      createElement () { return new Element() },
      getElementById (id: string) { return containers[id] }
    }
  })

  try {
    await import('../src/calendar/calendar.ts')
    const heading = (side: string) => containers[side].children[0].children[0]
    const month = (year: number, index: number) => new OriginalDate(year, index, 1)
      .toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    const expectMonths = (left: string, right: string) => {
      assert.equal(heading('current-calendar').children[0].textContent, left)
      assert.equal(heading('next-calendar').children[0].textContent, right)
    }
    const click = (side: string, label: string) => {
      const button = heading(side).children.find((child) => child.textContent === label)
      assert.ok(button, `${side}: missing ${label}`)
      button.handlers.click()
    }

    expectMonths(month(2024, 11), month(2025, 0))
    click('current-calendar', 'Next month')
    expectMonths(month(2025, 0), month(2025, 1))
    click('next-calendar', 'Next month')
    expectMonths(month(2025, 1), month(2025, 2))
    click('current-calendar', 'Previous month')
    expectMonths(month(2025, 0), month(2025, 1))
    click('next-calendar', 'Previous month')
    expectMonths(month(2024, 11), month(2025, 0))
    click('current-calendar', 'Previous month')
    click('next-calendar', 'Today')
    expectMonths(month(2024, 11), month(2025, 0))
  } finally {
    global.Date = OriginalDate
    if (originalDocument === undefined) Reflect.deleteProperty(globalThis, 'document')
    else Object.defineProperty(globalThis, 'document', originalDocument)
  }
})

await test('calendar reports either missing container explicitly', async () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  try {
    for (const missing of ['current-calendar', 'next-calendar']) {
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: { getElementById: (id: string) => id === missing ? null : {} }
      })
      const modulePath = `../src/calendar/calendar.ts?missing=${missing}`
      await assert.rejects(import(modulePath), new RegExp(`Missing calendar container: ${missing}`))
    }
  } finally {
    if (originalDocument === undefined) Reflect.deleteProperty(globalThis, 'document')
    else Object.defineProperty(globalThis, 'document', originalDocument)
  }
})
