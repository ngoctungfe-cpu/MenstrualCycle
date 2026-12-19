import { db, updateSettings, type DayLog } from './db'
import { isISODate, todayISO } from '../domain/dates'

const APP = 'period-tracker'
const VERSION = 1
const INVALID = 'File sao lưu không hợp lệ'

export async function exportBackup(): Promise<string> {
  const days = await db.days.orderBy('date').toArray()
  await updateSettings({ lastBackupAt: todayISO() })
  return JSON.stringify({ app: APP, version: VERSION, days }, null, 2)
}

const FLOWS = ['light', 'medium', 'heavy']

function isDayLog(v: unknown): v is DayLog {
  if (!v || typeof v !== 'object') return false
  const d = v as Record<string, unknown>
  return (
    isISODate(d.date) &&
    typeof d.period === 'boolean' &&
    Array.isArray(d.symptoms) && d.symptoms.every((s) => typeof s === 'string') &&
    (d.flow === undefined || FLOWS.includes(d.flow as string)) &&
    (d.mood === undefined || typeof d.mood === 'string') &&
    (d.note === undefined || typeof d.note === 'string')
  )
}

export async function importBackup(json: string): Promise<number> {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error(INVALID)
  }
  const obj = data as { app?: unknown; version?: unknown; days?: unknown }
  if (!obj || obj.app !== APP || obj.version !== VERSION || !Array.isArray(obj.days) || !obj.days.every(isDayLog)) {
    throw new Error(INVALID)
  }
  const days = obj.days as DayLog[]
  await db.transaction('rw', db.days, async () => {
    await db.days.clear()
    await db.days.bulkPut(days)
  })
  return days.length
}
