import { cycleStatus, type Period, type Prediction } from './cycles'
import { diffDays, type ISODate } from './dates'

export type MoodKey = 'hon' | 'tinh-nghich' | 'cau' | 'nu-hoang' | 'lo' | 'khoc'

export type Mood = { key: MoodKey; label: string; emoji: string }

/** Sticker images come from the encrypted pack, keyed by `key` (see scripts/encrypt-stickers.ts). */
export const MOODS: Mood[] = [
  { key: 'hon', label: 'Vui', emoji: '😘' },
  { key: 'tinh-nghich', label: 'Tinh nghịch', emoji: '😜' },
  { key: 'cau', label: 'Cáu gắt', emoji: '😤' },
  { key: 'nu-hoang', label: 'Nữ hoàng', emoji: '👑' },
  { key: 'lo', label: 'Lo âu', emoji: '😟' },
  { key: 'khoc', label: 'Buồn', emoji: '😭' },
]

const LEGACY: Record<string, MoodKey> = { 'Bình thường': 'tinh-nghich' }

/** Day logs store the mood label; v1 labels keep working. */
export function moodByLabel(label: string | undefined): Mood | undefined {
  if (!label) return undefined
  const key = LEGACY[label]
  return MOODS.find((m) => m.label === label || m.key === key)
}

export function moodByKey(key: MoodKey): Mood {
  return MOODS.find((m) => m.key === key)!
}

/** Which sticker the app wears today, based on where she is in the cycle. */
export function mascotFor(today: ISODate, periods: Period[], pred: Prediction): MoodKey {
  const s = cycleStatus(today, periods, pred)
  if (s.kind === 'inPeriod') return 'nu-hoang'
  if (s.kind === 'late') return s.days >= 7 ? 'khoc' : 'lo'
  if (s.kind === 'countdown') {
    if (s.days <= 5) return 'cau'
    const next = pred.upcoming[0]
    if (next && today >= next.fertileStart && today <= next.fertileEnd) return 'tinh-nghich'
  }
  return 'hon'
}

export function cyclePosition(today: ISODate, periods: Period[], pred: Prediction): { day: number; length: number } | null {
  const past = periods.filter((p) => p.start <= today)
  const last = past[past.length - 1]
  if (!last) return null
  return { day: diffDays(last.start, today) + 1, length: pred.avgCycle }
}
