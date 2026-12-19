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
  const gaps: number[] = []
  for (let i = 1; i < periods.length; i++) gaps.push(diffDays(periods[i - 1].start, periods[i].start))
  const recent = gaps.filter((c) => c >= 15 && c <= 60).slice(-WINDOW)
  // The latest period may still be going on; only finished ones count for length.
  const finished = periods.filter((p) => diffDays(p.end, today) > 1).slice(-WINDOW)
  const avgPeriod = finished.length ? mean(finished.map((p) => p.length)) : undefined
  const avgCycle = recent.length ? mean(recent) : undefined
  const minCycle = recent.length ? Math.min(...recent) : undefined
  const maxCycle = recent.length ? Math.max(...recent) : undefined
  const enough = recent.length >= 3
  const regular = enough && maxCycle! - minCycle! <= 7
  const findings: Finding[] = []

  if (!enough) {
    findings.push({ level: 'note', text: 'Ghi thêm vài kỳ nữa (ít nhất 4 kỳ) để app đánh giá độ đều chính xác hơn nha.' })
  } else if (regular) {
    findings.push({ level: 'ok', text: `Các chu kỳ chỉ lệch nhau ${maxCycle! - minCycle!} ngày, rất đều.` })
  } else {
    findings.push({
      level: 'note',
      text: `Các chu kỳ lệch nhau tới ${maxCycle! - minCycle!} ngày. Ngủ đủ giấc, bớt căng thẳng và ăn uống đều bữa sẽ giúp chu kỳ ổn định hơn.`,
    })
    findings.push({ level: 'warn', text: 'Chu kỳ không đều kéo dài vài tháng, nên đi khám phụ khoa để kiểm tra.' })
  }
  if (avgCycle !== undefined && avgCycle > 35) findings.push({ level: 'warn', text: 'Chu kỳ trung bình dài hơn 35 ngày, nên hỏi bác sĩ cho yên tâm.' })
  if (avgCycle !== undefined && avgCycle < 21) findings.push({ level: 'warn', text: 'Chu kỳ trung bình ngắn hơn 21 ngày, nên hỏi bác sĩ cho yên tâm.' })
  if (gaps.some((g) => g > 60)) findings.push({ level: 'warn', text: 'Có lần cách nhau hơn 60 ngày mới có kinh, nên đi khám để kiểm tra.' })
  if (avgPeriod !== undefined && avgPeriod > 7) {
    findings.push({ level: 'warn', text: 'Kỳ kinh thường kéo dài hơn 7 ngày, nên đi khám để kiểm tra.' })
  }
  const lastStart = periods.at(-1)?.start
  const since = lastStart ? diffDays(lastStart, today) : 0
  const usual = avgCycle ?? 28
  if (lastStart && since > Math.max(usual + 7, 45)) {
    findings.push({ level: 'warn', text: `Đã ${since} ngày từ kỳ trước, trễ khá lâu rồi. Thử que thử thai hoặc đi khám cho yên tâm nha.` })
  }
  const last = gaps.at(-1)
  if (enough && last !== undefined && Math.abs(last - avgCycle!) >= 7) {
    findings.push({ level: 'note', text: `Kỳ vừa rồi lệch ${Math.abs(last - avgCycle!)} ngày so với bình thường. Thỉnh thoảng một lần thì không sao.` })
  }

  const warn = findings.some((f) => f.level === 'warn')
  const verdict: Verdict = !enough ? 'chua-du' : regular ? 'deu' : 'khong-deu'
  return {
    verdict,
    title: verdict === 'chua-du' ? 'Chưa đủ dữ liệu' : regular ? 'Chu kỳ đều' : 'Chu kỳ chưa đều',
    mood: warn || verdict === 'khong-deu' ? 'lo' : verdict === 'deu' ? 'hon' : 'tinh-nghich',
    cycles: recent.length, avgCycle, minCycle, maxCycle, avgPeriod, findings,
  }
}

export type Todo = { date: ISODate; text: string }

/** Dated things to do around the next cycle, from today on, in date order. */
export function upcomingTodos(pred: Prediction, today: ISODate): Todo[] {
  const next = pred.upcoming[0]
  if (!next) return []
  if (next.start < today) {
    return [{ date: today, text: `Đang trễ ${diffDays(next.start, today)} ngày so với dự kiến. Trễ hơn 1 tuần thì nên thử que hoặc đi khám.` }]
  }
  const todos: Todo[] = [
    { date: next.fertileStart, text: 'Bắt đầu những ngày dễ thụ thai (ước tính, không dùng để tránh thai)' },
    { date: next.ovulation, text: 'Ngày rụng trứng dự kiến' },
    { date: addDays(next.start, -5), text: 'Bớt mặn, bớt cà phê để đỡ phù và cáu' },
    { date: addDays(next.start, -2), text: 'Bỏ sẵn băng vệ sinh vào túi' },
    { date: next.start, text: 'Dự kiến tới kỳ, nhớ mang băng và uống nước ấm' },
  ]
  return todos.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date))
}
