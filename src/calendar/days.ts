export interface CyclePreview {
  startDate: string
  startTime: number
  cycleLength: number
  periodDuration: number
}

export class CycleInputError extends Error {}

export function parseCycleInputs (startDate: string, cycleLength: string, periodDuration: string, today: string): CyclePreview {
  const startTime = Date.parse(`${startDate}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || startDate.startsWith('0000') ||
    !Number.isFinite(startTime) || new Date(startTime).toISOString().slice(0, 10) !== startDate || startDate > today) {
    throw new CycleInputError('Choose a valid last period start date no later than today.')
  }
  const cycle = Number(cycleLength)
  const duration = Number(periodDuration)
  if (!Number.isSafeInteger(cycle) || cycle < 1) {
    throw new CycleInputError('Cycle length must be a positive whole number of days.')
  }
  if (!Number.isSafeInteger(duration) || duration < 1) {
    throw new CycleInputError('Period duration must be a positive whole number of days.')
  }
  if (duration > cycle) {
    throw new CycleInputError('Period duration must be no greater than cycle length.')
  }
  return { startDate, startTime, cycleLength: cycle, periodDuration: duration }
}

export function periodKind (date: string, cycle: CyclePreview): 'period' | 'predicted' | null {
  const elapsed = (Date.parse(`${date}T00:00:00Z`) - cycle.startTime) / 86_400_000
  if (elapsed < 0 || elapsed % cycle.cycleLength >= cycle.periodDuration) return null
  return elapsed < cycle.periodDuration ? 'period' : 'predicted'
}

export type CycleDayKind = 'period' | 'predicted' | 'fertile' | 'ovulation' | 'pms'

export function cycleDayKind (date: string, cycle: CyclePreview): CycleDayKind | null {
  const period = periodKind(date, cycle)
  if (period) return period
  const elapsed = (Date.parse(`${date}T00:00:00Z`) - cycle.startTime) / 86_400_000
  if (elapsed < 0) return null
  const daysUntilPeriod = cycle.cycleLength - (elapsed % cycle.cycleLength)
  if (cycle.cycleLength > 14) {
    const daysUntilOvulation = daysUntilPeriod >= 14
      ? daysUntilPeriod - 14
      : cycle.cycleLength - 14 + daysUntilPeriod
    if (daysUntilOvulation === 0) return 'ovulation'
    if (daysUntilOvulation <= 5) return 'fertile'
  }
  return daysUntilPeriod <= 7 ? 'pms' : null
}

function utcDate (year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setUTCFullYear(year, month, day)
  return date
}

export function calendarDays (year: number, month: number) {
  const first = utcDate(year, month - 1, 1)
  const last = utcDate(year, month, 0)
  const leading = (first.getUTCDay() + 6) % 7
  const trailing = (7 - ((leading + last.getUTCDate()) % 7)) % 7
  const days: { date: string; day: number; currentMonth: boolean }[] = []

  for (let offset = -leading; offset < last.getUTCDate() + trailing; offset += 1) {
    const date = utcDate(year, month - 1, 1 + offset)
    days.push({
      date: date.toISOString().slice(0, 10),
      day: date.getUTCDate(),
      currentMonth: date.getUTCMonth() === first.getUTCMonth()
    })
  }
  return days
}
