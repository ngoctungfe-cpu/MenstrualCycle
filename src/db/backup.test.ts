import { beforeEach, describe, expect, it } from 'vitest'
import { db, getSettings, saveDay, saveWeight, updateSettings, type DayLog } from './db'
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

describe('health data', () => {
  beforeEach(async () => { await db.weights.clear() })

  it('saveWeight stores one weigh-in per day, rounded to 0.1 kg', async () => {
    await saveWeight('2026-12-19', 52.34)
    await saveWeight('2026-12-19', 52.46)
    expect(await db.weights.toArray()).toEqual([{ date: '2026-12-19', kg: 52.5 }])
  })
  it('saveWeight rejects values outside 20–250 kg', async () => {
    await expect(saveWeight('2026-12-19', 5)).rejects.toThrow()
    await expect(saveWeight('2026-12-19', Number.NaN)).rejects.toThrow()
  })
  it('backup round-trips weights and the health profile', async () => {
    await saveWeight('2026-12-01', 52)
    await updateSettings({ heightCm: 158, birthYear: 1990, activity: 'vua', hideWeight: true })
    const json = await exportBackup()
    await db.weights.clear()
    await db.settings.clear()
    await importBackup(json)
    expect(await db.weights.toArray()).toEqual([{ date: '2026-12-01', kg: 52 }])
    const s = await getSettings()
    expect([s.heightCm, s.birthYear, s.activity, s.hideWeight]).toEqual([158, 1990, 'vua', true])
  })
  it('an old backup without weights still imports and keeps current weights', async () => {
    await saveWeight('2026-12-01', 52)
    const old = JSON.stringify({ app: 'period-tracker', version: 1, days: [a] })
    expect(await importBackup(old)).toBe(1)
    expect(await db.weights.count()).toBe(1)
  })
  it('rejects a backup with a bad weight row', async () => {
    const bad = JSON.stringify({ app: 'period-tracker', version: 1, days: [], weights: [{ date: '2026-12-01', kg: 'x' }] })
    await expect(importBackup(bad)).rejects.toThrow('File sao lưu không hợp lệ')
  })
  it('a backup profile can only touch health fields, never the Face ID lock', async () => {
    await updateSettings({ lockEnabled: true, credentialId: 'abc' })
    const evil = JSON.stringify({ app: 'period-tracker', version: 1, days: [], profile: { heightCm: 160, lockEnabled: false, credentialId: 'x' } })
    await importBackup(evil)
    const s = await getSettings()
    expect([s.lockEnabled, s.credentialId, s.heightCm]).toEqual([true, 'abc', 160])
  })
  it('rejects a profile with an impossible height or birth year', async () => {
    const bad = (profile: object) => JSON.stringify({ app: 'period-tracker', version: 1, days: [], profile })
    await expect(importBackup(bad({ heightCm: -5 }))).rejects.toThrow('File sao lưu không hợp lệ')
    await expect(importBackup(bad({ birthYear: 3000 }))).rejects.toThrow('File sao lưu không hợp lệ')
  })
})
