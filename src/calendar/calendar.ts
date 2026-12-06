import { calendarDays, CycleInputError, parseCycleInputs, cycleDayKind } from './days.ts'
import type { CyclePreview } from './days.ts'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dayLabels = {
  period: 'Entered period',
  predicted: 'Predicted period',
  fertile: 'Estimated fertile window',
  ovulation: 'Estimated ovulation',
  pms: 'Estimated PMS'
}
const today = new Date()
const todayKey = today.toISOString().slice(0, 10)
function calendarElement<T extends HTMLElement> (id: string): T {
  const element = document.querySelector<T>(`#${id}`)
  if (!element) throw new Error(`Missing calendar element: ${id}`)
  return element
}
const currentCalendar = calendarElement('current-calendar')
const form = calendarElement<HTMLFormElement>('cycle-form')
const startInput = calendarElement<HTMLInputElement>('period-start')
const cycleInput = calendarElement<HTMLInputElement>('cycle-length')
const durationInput = calendarElement<HTMLInputElement>('period-duration')
const error = calendarElement('cycle-error')
const status = calendarElement('cycle-status')
startInput.setAttribute('max', todayKey)
let selected = monthStart(today)
let preview: CyclePreview | null = null

for (const [id, input, label] of [
  ['cycle-length', cycleInput, 'Cycle length'],
  ['period-duration', durationInput, 'Period duration']
] as const) {
  for (const [action, offset] of [['decrease', -1], ['increase', 1]] as const) {
    const button = calendarElement<HTMLButtonElement>(`${id}-${action}`)
    button.addEventListener('click', () => {
      const value = input.valueAsNumber
      if (!Number.isSafeInteger(value) || value < 1) {
        error.textContent = `${label} must be a positive whole number of days.`
        return
      }
      const next = Math.max(1, value + offset)
      if (!Number.isSafeInteger(next)) {
        error.textContent = `${label} is too large to increase. Enter a smaller number of days.`
        return
      }
      input.value = String(next)
      error.textContent = ''
    })
  }
}

function monthStart (date: Date): Date {
  const month = new Date(date.getTime())
  month.setUTCDate(1)
  return month
}

function renderCalendar (container: HTMLElement, month: Date): void {
  const section = document.createElement('section')
  section.className = 'calendar-month'
  const heading = document.createElement('div')
  heading.className = 'calendar-month-header'
  const title = document.createElement('h2')
  title.className = 'calendar-month-header-selected-month'
  title.textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  for (const [label, offset] of [['Previous month', -1], ['Next month', 1], ['Today', 0]] as const) {
    const button = document.createElement('button')
    button.type = 'button'
    if (offset === 0) {
      button.textContent = label
    } else {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      icon.setAttribute('viewBox', '0 0 24 24')
      icon.setAttribute('aria-hidden', 'true')
      icon.setAttribute('focusable', 'false')
      icon.setAttribute('fill', 'none')
      icon.setAttribute('stroke', 'currentColor')
      icon.setAttribute('stroke-width', '2')
      icon.setAttribute('stroke-linecap', 'round')
      icon.setAttribute('stroke-linejoin', 'round')
      const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
      arrow.setAttribute('points', offset === -1 ? '15 6 9 12 15 18' : '9 6 15 12 9 18')
      icon.append(arrow)
      button.append(icon)
    }
    button.setAttribute('aria-label', label)
    button.addEventListener('click', () => {
      if (offset === 0) selected = monthStart(today)
      else selected.setUTCMonth(selected.getUTCMonth() + offset)
      renderCalendar(currentCalendar, selected)
    })
    heading.append(button)
    if (offset === -1) heading.append(title)
  }
  section.append(heading)
  const weekdayList = document.createElement('ol')
  weekdayList.className = 'day-of-week'
  for (const day of weekdays) {
    const item = document.createElement('li')
    item.textContent = day
    weekdayList.append(item)
  }
  section.append(weekdayList)
  const grid = document.createElement('ol')
  grid.className = 'days-grid'
  for (const day of calendarDays(month.getUTCFullYear(), month.getUTCMonth() + 1)) {
    const item = document.createElement('li')
    item.className = 'calendar-day'
    item.setAttribute('data-date', day.date)
    item.setAttribute('aria-label', day.date)
    if (!day.currentMonth) item.classList.add('calendar-day--not-current')
    if (day.date === todayKey) {
      item.classList.add('calendar-day--today')
      item.setAttribute('aria-current', 'date')
    }
    const kind = preview && day.currentMonth ? cycleDayKind(day.date, preview) : null
    if (kind) {
      item.classList.add(`calendar-day--${kind}`)
      item.setAttribute('aria-label', `${day.date}: ${dayLabels[kind]}`)
    }
    const label = document.createElement('span')
    label.textContent = String(day.day)
    item.append(label)
    grid.append(item)
  }
  section.append(grid)
  container.replaceChildren(section)
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  let cycle: CyclePreview
  try {
    cycle = parseCycleInputs(startInput.value, cycleInput.value, durationInput.value, new Date().toISOString().slice(0, 10))
  } catch (cause) {
    if (!(cause instanceof CycleInputError)) throw cause
    error.textContent = cause.message
    return
  }
  error.textContent = ''
  preview = cycle
  selected = monthStart(new Date(cycle.startTime))
  selected.setUTCMonth(selected.getUTCMonth() + 1)
  renderCalendar(currentCalendar, selected)
  status.textContent = cycle.cycleLength <= 14
    ? 'Fertile window and ovulation estimates are unavailable for cycles of 14 days or less with this timing rule.'
    : ''
})

renderCalendar(currentCalendar, selected)
