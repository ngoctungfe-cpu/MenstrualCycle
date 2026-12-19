import { beforeEach, describe, expect, it } from 'vitest'
import { db, getSettings, saveDay, type DayLog } from './db'
import { exportBackup, importBackup, markBackedUp } from './backup'
import { todayISO } from '../domain/dates'

const a: DayLog = { date: '2026-01-01', period: true, flow: 'heavy', symptoms: ['Mụn'] }
const b: DayLog = { date: '2026-01-02', period: false, symptoms: [], note: 'mệt' }

beforeEach(async () => {
  await db.days.clear()
  await db.settings.clear()
})

describe('saveDay', () => {
  it('stores a log', async () => {
    await saveDay(a)
    expect(await db.days.get('2026-01-01')).toEqual(a)
  })
  it('deletes an empty log', async () => {
    await saveDay(a)
    await saveDay({ date: '2026-01-01', period: false, symptoms: [] })
    expect(await db.days.get('2026-01-01')).toBeUndefined()
  })
})

describe('backup', () => {
  it('round-trips through export and import', async () => {
    await saveDay(a)
    await saveDay(b)
    const json = await exportBackup()
    await db.days.clear()
    expect(await importBackup(json)).toBe(2)
    expect(await db.days.toArray()).toEqual([a, b])
  })
  it('export alone does not record a backup', async () => {
    await exportBackup()
    expect((await getSettings()).lastBackupAt).toBeUndefined()
  })
  it('markBackedUp records lastBackupAt as today', async () => {
    await markBackedUp()
    expect((await getSettings()).lastBackupAt).toBe(todayISO())
  })
  it('rejects foreign JSON and keeps existing data', async () => {
    await saveDay(a)
    await expect(importBackup('{"foo":1}')).rejects.toThrow('File sao lưu không hợp lệ')
    expect(await db.days.count()).toBe(1)
  })
  it('rejects non-JSON', async () => {
    await expect(importBackup('not json')).rejects.toThrow('File sao lưu không hợp lệ')
  })
  it('rejects a day with an invalid date', async () => {
    await saveDay(a)
    const bad = JSON.stringify({ app: 'period-tracker', version: 1, days: [{ date: '2026-13-40', period: true, symptoms: [] }] })
    await expect(importBackup(bad)).rejects.toThrow('File sao lưu không hợp lệ')
    expect(await db.days.count()).toBe(1)
  })
})
