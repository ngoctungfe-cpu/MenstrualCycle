import Dexie, { type EntityTable } from 'dexie'
import type { ISODate } from '../domain/dates'
import type { Activity, WeighIn } from '../domain/health'

export type Flow = 'light' | 'medium' | 'heavy'

export type DayLog = {
  date: ISODate
  period: boolean
  flow?: Flow
  symptoms: string[]
  mood?: string
  note?: string
}

export type Settings = {
  id: 'main'
  lockEnabled: boolean
  credentialId?: string
  lastBackupAt?: ISODate
  onboarded?: boolean
  heightCm?: number
  birthYear?: number
  activity?: Activity
  hideWeight?: boolean
}

export type MediaRow = { key: 'stickers'; value: Record<string, string>; rev?: string }

export const db = new Dexie('chu-ky') as Dexie & {
  days: EntityTable<DayLog, 'date'>
  settings: EntityTable<Settings, 'id'>
  media: EntityTable<MediaRow, 'key'>
  weights: EntityTable<WeighIn, 'date'>
}

db.version(1).stores({ days: 'date', settings: 'id' })
db.version(2).stores({ days: 'date', settings: 'id', media: 'key' })
db.version(3).stores({ days: 'date', settings: 'id', media: 'key', weights: 'date' })

const isEmpty = (l: DayLog) => !l.period && !l.flow && l.symptoms.length === 0 && !l.mood && !l.note?.trim()

export async function saveDay(log: DayLog): Promise<void> {
  if (isEmpty(log)) await db.days.delete(log.date)
  else await db.days.put(log)
}

const DEFAULT_SETTINGS: Settings = { id: 'main', lockEnabled: false }

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('main')) ?? { ...DEFAULT_SETTINGS }
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<void> {
  await db.settings.put({ ...(await getSettings()), ...patch, id: 'main' })
}

export const isWeight = (kg: unknown): kg is number => typeof kg === 'number' && Number.isFinite(kg) && kg >= 20 && kg <= 250

export async function saveWeight(date: ISODate, kg: number): Promise<void> {
  if (!isWeight(kg)) throw new Error('Cân nặng chưa hợp lệ')
  await db.weights.put({ date, kg: Math.round(kg * 10) / 10 })
}
