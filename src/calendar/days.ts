export function calendarDays (year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const last = new Date(Date.UTC(year, month, 0))
  const leading = (first.getUTCDay() + 6) % 7
  const trailing = (7 - ((leading + last.getUTCDate()) % 7)) % 7
  const days: { date: string; day: number; currentMonth: boolean }[] = []

  for (let offset = -leading; offset < last.getUTCDate() + trailing; offset += 1) {
    const date = new Date(Date.UTC(year, month - 1, 1 + offset))
    days.push({
      date: date.toISOString().slice(0, 10),
      day: date.getUTCDate(),
      currentMonth: date.getUTCMonth() === first.getUTCMonth()
    })
  }
  return days
}
