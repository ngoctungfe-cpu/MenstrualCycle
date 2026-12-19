export type ISODate = string

const DAY = 86_400_000

function toUTC(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number)
  return Date.UTC(y, m - 1, day, 12)
}

function fromUTC(t: number): ISODate {
  return new Date(t).toISOString().slice(0, 10)
}

export function addDays(d: ISODate, n: number): ISODate {
  return fromUTC(toUTC(d) + n * DAY)
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY)
}

export function todayISO(now: Date = new Date()): ISODate {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function isISODate(v: unknown): v is ISODate {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && fromUTC(toUTC(v)) === v
}

/** 42 cells (6 weeks), weeks start on Monday. month0 is 0-based. */
export function monthGrid(year: number, month0: number): ISODate[] {
  const first = Date.UTC(year, month0, 1, 12)
  const weekday = (new Date(first).getUTCDay() + 6) % 7
  const start = fromUTC(first - weekday * DAY)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}
