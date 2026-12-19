import type { Period, Prediction } from './cycles'
import { addDays, diffDays, type ISODate } from './dates'
import type { MoodKey } from './mood'

/** The days of a period entered as start + length, clipped to today. */
export function periodRange(start: ISODate, length: number, today: ISODate): ISODate[] {
  return Array.from({ length }, (_, i) => addDays(start, i)).filter((d) => d <= today)
}

export type Finding = { level: 'ok' | 'note' | 'warn'; text: string }
export type Verdict = 'chua-du' | 'deu' | 'khong-deu'

export type Analysis = {
  verdict: Verdict
  title: string
  mood: MoodKey
  cycles: number
  avgCycle?: number
  minCycle?: number
  maxCycle?: number
  avgPeriod?: number
  findings: Finding[]
}

const WINDOW = 6
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)

export function analyzeCycles(all: Period[], today: ISODate): Analysis {
  const periods = all.filter((p) => p.start <= today)
  const cycles: number[] = []
  for (let i = 1; i < periods.length; i++) {
    const c = diffDays(periods[i - 1].start, periods[i].start)
    if (c >= 15 && c <= 60) cycles.push(c)
  }
  const recent = cycles.slice(-WINDOW)
  // The latest period may still be going on; only finished ones count for length.
  const finished = periods.filter((p) => diffDays(p.end, today) > 1).slice(-WINDOW)
  const avgPeriod = finished.length ? mean(finished.map((p) => p.length)) : undefined

  if (recent.length === 0) {
    return {
      verdict: 'chua-du', title: 'Chưa đủ dữ liệu', mood: 'tinh-nghich', cycles: 0, avgPeriod,
      findings: [{ level: 'note', text: 'Ghi thêm 2–3 kỳ nữa để app phân tích chính xác hơn nha.' }],
    }
  }

  const avgCycle = mean(recent)
  const minCycle = Math.min(...recent)
  const maxCycle = Math.max(...recent)
  const regular = maxCycle - minCycle <= 7
  const findings: Finding[] = []

  if (regular) findings.push({ level: 'ok', text: `Các chu kỳ chỉ lệch nhau ${maxCycle - minCycle} ngày, rất đều.` })
  else findings.push({
    level: 'note',
    text: `Các chu kỳ lệch nhau tới ${maxCycle - minCycle} ngày. Ngủ đủ giấc, bớt căng thẳng và ăn uống đều bữa sẽ giúp chu kỳ ổn định hơn.`,
  })
  if (!regular && recent.length >= 3) {
    findings.push({ level: 'warn', text: 'Chu kỳ không đều kéo dài vài tháng, nên đi khám phụ khoa để kiểm tra.' })
  }
  if (avgCycle > 35) findings.push({ level: 'warn', text: 'Chu kỳ trung bình dài hơn 35 ngày, nên hỏi bác sĩ cho yên tâm.' })
  if (avgCycle < 21) findings.push({ level: 'warn', text: 'Chu kỳ trung bình ngắn hơn 21 ngày, nên hỏi bác sĩ cho yên tâm.' })
  if (avgPeriod !== undefined && avgPeriod > 7) {
    findings.push({ level: 'warn', text: 'Kỳ kinh thường kéo dài hơn 7 ngày, nên đi khám để kiểm tra.' })
  }
  const last = cycles[cycles.length - 1]
  if (recent.length >= 2 && Math.abs(last - avgCycle) >= 7) {
    findings.push({ level: 'note', text: `Kỳ vừa rồi lệch ${Math.abs(last - avgCycle)} ngày so với bình thường. Thỉnh thoảng một lần thì không sao.` })
  }

  const worried = !regular || findings.some((f) => f.level === 'warn')
  return {
    verdict: regular ? 'deu' : 'khong-deu',
    title: regular ? 'Chu kỳ đều' : 'Chu kỳ chưa đều',
    mood: worried ? 'lo' : 'hon',
    cycles: recent.length, avgCycle, minCycle, maxCycle, avgPeriod, findings,
  }
}

export type Todo = { date: ISODate; text: string }

/** Dated things to do around the next cycle, from today on, in date order. */
export function upcomingTodos(pred: Prediction, today: ISODate): Todo[] {
  const next = pred.upcoming.find((u) => u.start >= today) ?? pred.upcoming[0]
  if (!next) return []
  const todos: Todo[] = [
    { date: next.fertileStart, text: 'Bắt đầu những ngày dễ thụ thai' },
    { date: next.ovulation, text: 'Ngày rụng trứng dự kiến' },
    { date: addDays(next.start, -5), text: 'Bớt mặn, bớt cà phê để đỡ phù và cáu' },
    { date: addDays(next.start, -2), text: 'Bỏ sẵn băng vệ sinh vào túi' },
    { date: next.start, text: 'Dự kiến tới kỳ, nhớ mang băng và uống nước ấm' },
  ]
  return todos.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date))
}
