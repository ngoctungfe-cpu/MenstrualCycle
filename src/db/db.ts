import Dexie, { type EntityTable } from 'dexie'
import type { ISODate } from '../domain/dates'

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
}

export type MediaRow = { key: 'stickers'; value: Record<string, string>; rev?: string }

export const db = new Dexie('chu-ky') as Dexie & {
  days: EntityTable<DayLog, 'date'>
  settings: EntityTable<Settings, 'id'>
  media: EntityTable<MediaRow, 'key'>
}

db.version(1).stores({ days: 'date', settings: 'id' })
db.version(2).stores({ days: 'date', settings: 'id', media: 'key' })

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
