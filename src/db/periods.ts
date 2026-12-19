import { db, saveDay } from './db'
import { findPeriods, type Period } from '../domain/cycles'
import { addDays, type ISODate } from '../domain/dates'

/**
 * Mark a whole period at once, keeping symptoms, mood and notes already logged on those days.
 * A recorded period that overlaps or touches the new one (within 2 days) is replaced, not merged.
 */
export async function savePeriod(dates: ISODate[]): Promise<void> {
  if (dates.length === 0) return
  const from = addDays(dates[0], -2)
  const to = addDays(dates[dates.length - 1], 2)
  await db.transaction('rw', db.days, async () => {
    const existing = findPeriods((await db.days.filter((d) => d.period).toArray()).map((d) => d.date))
    for (const p of existing) if (p.start <= to && p.end >= from) await removePeriod(p)
    for (const date of dates) {
      const cur = await db.days.get(date)
      await db.days.put({ ...(cur ?? { date, symptoms: [] }), date, period: true })
    }
  })
}

export async function removePeriod(p: Period): Promise<void> {
  await db.transaction('rw', db.days, async () => {
    for (let d = p.start; d <= p.end; d = addDays(d, 1)) {
      const cur = await db.days.get(d)
      if (cur) await saveDay({ ...cur, period: false, flow: undefined })
    }
  })
}
