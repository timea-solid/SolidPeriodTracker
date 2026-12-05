import { calendarDays } from './days.ts'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const today = new Date()
const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
function calendarContainer (id: string): HTMLElement {
  const container = document.getElementById(id)
  if (!container) throw new Error(`Missing calendar container: ${id}`)
  return container
}
const currentCalendar = calendarContainer('current-calendar')
const nextCalendar = calendarContainer('next-calendar')
let selected = new Date(today.getFullYear(), today.getMonth(), 1)

function renderCalendar (container: HTMLElement, month: Date): void {
  const section = document.createElement('section')
  section.className = 'calendar-month'
  const heading = document.createElement('div')
  heading.className = 'calendar-month-header'
  const title = document.createElement('h2')
  title.className = 'calendar-month-header-selected-month'
  title.textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  heading.append(title)
  for (const [label, offset] of [['Previous month', -1], ['Today', 0], ['Next month', 1]] as const) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', () => {
      selected = offset === 0
        ? new Date(today.getFullYear(), today.getMonth(), 1)
        : new Date(selected.getFullYear(), selected.getMonth() + offset, 1)
      renderCalendars()
    })
    heading.append(button)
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
  for (const day of calendarDays(month.getFullYear(), month.getMonth() + 1)) {
    const item = document.createElement('li')
    item.className = 'calendar-day'
    if (!day.currentMonth) item.classList.add('calendar-day--not-current')
    if (day.date === todayKey) item.classList.add('calendar-day--today')
    const label = document.createElement('span')
    label.textContent = String(day.day)
    item.append(label)
    grid.append(item)
  }
  section.append(grid)
  container.replaceChildren(section)
}

function renderCalendars () {
  renderCalendar(currentCalendar, selected)
  renderCalendar(nextCalendar, new Date(selected.getFullYear(), selected.getMonth() + 1, 1))
}

renderCalendars()
