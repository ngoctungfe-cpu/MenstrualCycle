import { beforeEach, describe, expect, it } from 'vitest'
import { db, saveDay } from './db'
import { removePeriod, savePeriod } from './periods'

beforeEach(async () => { await db.days.clear() })

describe('savePeriod', () => {
  it('marks every day as a period day and keeps what was already logged', async () => {
    await saveDay({ date: '2026-11-02', period: false, symptoms: ['Mụn'], mood: 'Vui' })
    await savePeriod(['2026-11-01', '2026-11-02', '2026-11-03'])
    const days = await db.days.orderBy('date').toArray()
    expect(days.map((d) => d.date)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03'])
    expect(days.every((d) => d.period)).toBe(true)
    expect(days[1]).toMatchObject({ symptoms: ['Mụn'], mood: 'Vui' })
  })
})

describe('removePeriod', () => {
  it('unmarks the days, deleting ones left empty and keeping the rest', async () => {
    await savePeriod(['2026-11-01', '2026-11-02'])
    await saveDay({ date: '2026-11-02', period: true, symptoms: [], note: 'đau' })
    await removePeriod({ start: '2026-11-01', end: '2026-11-02', length: 2 })
    const days = await db.days.toArray()
    expect(days).toEqual([{ date: '2026-11-02', period: false, symptoms: [], note: 'đau' }])
  })
})

describe('savePeriod over an existing nearby period', () => {
  it('replaces a period that overlaps or touches the new one instead of merging', async () => {
    await savePeriod(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'])
    await savePeriod(['2026-11-06', '2026-11-07', '2026-11-08'])
    const days = (await db.days.filter((d) => d.period).toArray()).map((d) => d.date)
    expect(days).toEqual(['2026-11-06', '2026-11-07', '2026-11-08'])
  })
})
