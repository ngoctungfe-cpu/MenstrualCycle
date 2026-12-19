import { db, updateSettings, type DayLog, type Settings } from './db'
import { diffDays, isISODate, todayISO, type ISODate } from '../domain/dates'

const APP = 'period-tracker'
const VERSION = 1
const INVALID = 'File sao lưu không hợp lệ'

export async function exportBackup(): Promise<string> {
  const days = await db.days.orderBy('date').toArray()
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

/** Call only once the file has actually been handed to the user. */
export async function markBackedUp(): Promise<void> {
  await updateSettings({ lastBackupAt: todayISO() })
}

export function needsBackupReminder(s: Settings, today: ISODate, hasData: boolean): boolean {
  if (!hasData) return false
  return !s.lastBackupAt || diffDays(s.lastBackupAt, today) >= 30
}

/** Validate a backup file and return its days; throws on anything invalid. */
export function parseBackup(json: string): DayLog[] {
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
  return obj.days as DayLog[]
}

export async function importBackup(json: string): Promise<number> {
  const days = parseBackup(json)
  await db.transaction('rw', db.days, async () => {
    await db.days.clear()
    await db.days.bulkPut(days)
  })
  return days.length
}
