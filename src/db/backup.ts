import { db, getSettings, isWeight, updateSettings, type DayLog, type Settings } from './db'
import type { WeighIn } from '../domain/health'
import { diffDays, isISODate, todayISO, type ISODate } from '../domain/dates'

const APP = 'period-tracker'
const VERSION = 1
const INVALID = 'File sao lưu không hợp lệ'

export async function exportBackup(): Promise<string> {
  const days = await db.days.orderBy('date').toArray()
  const weights = await db.weights.orderBy('date').toArray()
  const { heightCm, birthYear, activity, hideWeight } = await getSettings()
  const profile = { heightCm, birthYear, activity, hideWeight }
  return JSON.stringify({ app: APP, version: VERSION, days, weights, profile }, null, 2)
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

const ACTIVITY = ['it', 'vua', 'nhieu']
const isWeighIn = (v: unknown): v is WeighIn =>
  !!v && typeof v === 'object' && isISODate((v as WeighIn).date) && isWeight((v as WeighIn).kg)

export type Profile = Pick<Settings, 'heightCm' | 'birthYear' | 'activity' | 'hideWeight'>
const optRange = (v: unknown, lo: number, hi: number) =>
  v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi)
function isProfile(v: unknown): v is Profile {
  if (!v || typeof v !== 'object') return false
  const p = v as Record<string, unknown>
  return optRange(p.heightCm, 100, 220) && optRange(p.birthYear, 1900, new Date().getFullYear()) &&
    (p.activity === undefined || ACTIVITY.includes(p.activity as string)) &&
    (p.hideWeight === undefined || typeof p.hideWeight === 'boolean')
}

export type BackupData = { days: DayLog[]; weights?: WeighIn[]; profile?: Profile }

/** Call only once the file has actually been handed to the user. */
export async function markBackedUp(): Promise<void> {
  await updateSettings({ lastBackupAt: todayISO() })
}

export function needsBackupReminder(s: Settings, today: ISODate, hasData: boolean): boolean {
  if (!hasData) return false
  return !s.lastBackupAt || diffDays(s.lastBackupAt, today) >= 30
}

/** Validate a backup file; throws on anything invalid. Older files have no health data. */
export function parseBackup(json: string): BackupData {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error(INVALID)
  }
  const obj = data as { app?: unknown; version?: unknown; days?: unknown; weights?: unknown; profile?: unknown }
  if (!obj || obj.app !== APP || obj.version !== VERSION || !Array.isArray(obj.days) || !obj.days.every(isDayLog)) {
    throw new Error(INVALID)
  }
  if (obj.weights !== undefined && !(Array.isArray(obj.weights) && obj.weights.every(isWeighIn))) throw new Error(INVALID)
  if (obj.profile !== undefined && !isProfile(obj.profile)) throw new Error(INVALID)
  const p = obj.profile as Profile | undefined
  // Copy only health fields so a backup can never touch the lock or other settings.
  const profile = p && { heightCm: p.heightCm, birthYear: p.birthYear, activity: p.activity, hideWeight: p.hideWeight }
  return { days: obj.days as DayLog[], weights: obj.weights as WeighIn[] | undefined, profile }
}

export async function importBackup(json: string): Promise<number> {
  const { days, weights, profile } = parseBackup(json)
  await db.transaction('rw', db.days, db.weights, db.settings, async () => {
    await db.days.clear()
    await db.days.bulkPut(days)
    if (weights) {
      await db.weights.clear()
      await db.weights.bulkPut(weights)
    }
    if (profile) await updateSettings(profile)
  })
  return days.length
}
