import type { CycleStatus } from './cycles'
import { addDays, type ISODate } from './dates'
import type { MoodKey } from './mood'

export type Activity = 'it' | 'vua' | 'nhieu'
export type WeighIn = { date: ISODate; kg: number }

export const ACTIVITIES: { key: Activity; label: string; factor: number }[] = [
  { key: 'it', label: 'Ít vận động', factor: 1.2 },
  { key: 'vua', label: 'Vừa phải', factor: 1.375 },
  { key: 'nhieu', label: 'Năng động', factor: 1.55 },
]

const ok = (n: number) => Number.isFinite(n) && n > 0

export function bmi(kg: number, cm: number): number | null {
  if (!ok(kg) || !ok(cm)) return null
  const m = cm / 100
  return Math.round((kg / (m * m)) * 10) / 10
}

export type BmiBand = { key: 'gay' | 'can-doi' | 'hoi-tron' | 'tron'; label: string; mood: MoodKey; message: string }

/** WHO Asia-Pacific cut-offs, worded gently. */
export function bmiBand(v: number): BmiBand {
  if (v < 18.5) return { key: 'gay', label: 'Hơi gầy', mood: 'lo', message: 'Vợ ăn thêm chút nữa nha, chồng lo đó.' }
  if (v < 23) return { key: 'can-doi', label: 'Cân đối', mood: 'nu-hoang', message: 'Dáng chuẩn nữ hoàng luôn. Giữ vậy nha!' }
  if (v < 25) return { key: 'hoi-tron', label: 'Hơi tròn', mood: 'tinh-nghich', message: 'Tròn tròn dễ thương. Đi bộ thêm chút là đẹp.' }
  return { key: 'tron', label: 'Tròn trịa', mood: 'lo', message: 'Mình cùng ăn lành, vận động nhẹ mỗi ngày nha.' }
}

export function dailyEnergy(p: { kg: number; cm: number; age: number; activity: Activity }): number | null {
  if (!ok(p.kg) || !ok(p.cm) || !ok(p.age)) return null
  const bmr = 10 * p.kg + 6.25 * p.cm - 5 * p.age - 161
  const factor = ACTIVITIES.find((a) => a.key === p.activity)?.factor ?? 1.2
  return Math.round((bmr * factor) / 50) * 50
}

export function dailyWaterMl(kg: number): number {
  return Math.round((kg * 33) / 100) * 100
}

/** Change between the first and last weigh-in of the last 30 days, or null. */
export function weightTrend(weights: WeighIn[], today: ISODate): number | null {
  const from = addDays(today, -30)
  const recent = weights.filter((w) => w.date >= from && w.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  if (recent.length < 2) return null
  return Math.round((recent[recent.length - 1].kg - recent[0].kg) * 10) / 10
}

export type Phase = 'period' | 'pms' | 'fertile' | 'normal'

export function healthPhase(s: CycleStatus, fertileToday: boolean): Phase {
  if (s.kind === 'inPeriod') return 'period'
  if (s.kind === 'late' || (s.kind === 'countdown' && s.days <= 5)) return 'pms'
  if (fertileToday) return 'fertile'
  return 'normal'
}

export type FoodTips = { title: string; mood: MoodKey; tips: string[]; waterNote: boolean }

const TIPS: Record<Phase, FoodTips> = {
  period: {
    title: 'Đang tới kỳ',
    mood: 'nu-hoang',
    tips: ['Ăn món giàu sắt: thịt bò, gan, rau dền, rau bina', 'Uống nước ấm, trà gừng cho đỡ đau bụng', 'Bớt đồ lạnh, đồ cay và cà phê'],
    waterNote: true,
  },
  pms: {
    title: 'Sắp tới kỳ',
    mood: 'cau',
    tips: ['Ăn chuối, hạt, socola đen để đỡ cáu', 'Bớt mặn và trà sữa cho đỡ phù', 'Ngủ sớm, đi bộ nhẹ 20 phút'],
    waterNote: true,
  },
  fertile: {
    title: 'Ngày rụng trứng',
    mood: 'tinh-nghich',
    tips: ['Ăn cá, trứng, đậu để nạp đạm', 'Thêm rau xanh và trái cây nhiều màu', 'Uống đủ nước, da sẽ đẹp hơn'],
    waterNote: false,
  },
  normal: {
    title: 'Ngày bình thường',
    mood: 'hon',
    tips: ['Ăn đủ 3 bữa, đừng bỏ bữa sáng', 'Nửa đĩa là rau, thêm đạm và tinh bột vừa phải', 'Tập thể dục khoảng 30 phút'],
    waterNote: false,
  },
}

export function foodTips(phase: Phase): FoodTips {
  return TIPS[phase]
}
