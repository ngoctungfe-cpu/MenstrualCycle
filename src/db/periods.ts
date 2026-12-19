import { db, saveDay } from './db'
import type { Period } from '../domain/cycles'
import { addDays, type ISODate } from '../domain/dates'

/** Mark a whole period at once, keeping symptoms, mood and notes already logged on those days. */
export async function savePeriod(dates: ISODate[]): Promise<void> {
  await db.transaction('rw', db.days, async () => {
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
