import { addDays, diffDays, type ISODate } from './dates'

export type Period = { start: ISODate; end: ISODate; length: number }

export type UpcomingCycle = {
  start: ISODate
  end: ISODate
  ovulation: ISODate
  fertileStart: ISODate
  fertileEnd: ISODate
}

export type Prediction = { avgCycle: number; avgPeriod: number; upcoming: UpcomingCycle[] }

export type CycleStatus =
  | { kind: 'none' }
  | { kind: 'inPeriod'; day: number }
  | { kind: 'countdown'; days: number }
  | { kind: 'late'; days: number }

export const DEFAULT_CYCLE = 28
export const DEFAULT_PERIOD = 5
const MIN_CYCLE = 15
const MAX_CYCLE = 60
const WINDOW = 6

/** Group period days into periods; a gap of a single day is merged. */
export function findPeriods(periodDays: ISODate[]): Period[] {
  const days = [...new Set(periodDays)].sort()
  const out: Period[] = []
  for (const d of days) {
    const last = out[out.length - 1]
    if (last && diffDays(last.end, d) <= 2) {
      last.end = d
      last.length = diffDays(last.start, d) + 1
    } else {
      out.push({ start: d, end: d, length: 1 })
    }
  }
  return out
}

const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)

export function predict(
  periods: Period[],
  opts: { defaultCycle?: number; defaultPeriod?: number; count?: number; today?: ISODate } = {},
): Prediction {
  const { defaultCycle = DEFAULT_CYCLE, defaultPeriod = DEFAULT_PERIOD, count = 3, today } = opts
  // Periods starting after today are likely mistakes; never base predictions on them.
  if (today) periods = periods.filter((p) => p.start <= today)
  const cycles: number[] = []
  for (let i = 1; i < periods.length; i++) {
    const c = diffDays(periods[i - 1].start, periods[i].start)
    if (c >= MIN_CYCLE && c <= MAX_CYCLE) cycles.push(c)
  }
  const recentCycles = cycles.slice(-WINDOW)
  const avgCycle = recentCycles.length ? mean(recentCycles) : defaultCycle
  // A period that may still be ongoing (ended today or yesterday) has an unknown final length.
  const finished = today ? periods.filter((p) => diffDays(p.end, today) > 1) : periods
  const lengths = finished.slice(-WINDOW).map((p) => p.length)
  const avgPeriod = lengths.length ? mean(lengths) : defaultPeriod

  const upcoming: UpcomingCycle[] = []
  const last = periods[periods.length - 1]
  if (last) {
    let start = last.start
    for (let i = 0; i < count; i++) {
      start = addDays(start, avgCycle)
      const ovulation = addDays(start, -14)
      upcoming.push({
        start,
        end: addDays(start, avgPeriod - 1),
        ovulation,
        fertileStart: addDays(ovulation, -5),
        fertileEnd: addDays(ovulation, 1),
      })
    }
  }
  return { avgCycle, avgPeriod, upcoming }
}

export function cycleStatus(today: ISODate, periods: Period[], pred: Prediction): CycleStatus {
  const current = periods.find((p) => p.start <= today && today <= p.end)
  if (current) return { kind: 'inPeriod', day: diffDays(current.start, today) + 1 }
  const next = pred.upcoming[0]
  if (!next) return { kind: 'none' }
  const days = diffDays(today, next.start)
  return days >= 0 ? { kind: 'countdown', days } : { kind: 'late', days: -days }
}
