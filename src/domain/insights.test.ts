import { describe, expect, it } from 'vitest'
import { analyzeCycles, periodRange, upcomingTodos } from './insights'
import { findPeriods, predict, type Period } from './cycles'
import { addDays, type ISODate } from './dates'

const periodsFrom = (starts: ISODate[], len = 5): Period[] =>
  findPeriods(starts.flatMap((s) => Array.from({ length: len }, (_, i) => addDays(s, i))))

describe('periodRange', () => {
  it('lists length days from start, never past today', () => {
    expect(periodRange('2026-12-01', 3, '2026-12-19')).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(periodRange('2026-12-18', 5, '2026-12-19')).toEqual(['2026-12-18', '2026-12-19'])
  })
})

describe('analyzeCycles', () => {
  const today = '2026-12-19'
  it('asks for more data with fewer than two periods', () => {
    const a = analyzeCycles(periodsFrom(['2026-12-01']), today)
    expect(a.verdict).toBe('chua-du')
    expect(a.mood).toBe('tinh-nghich')
  })
  it('calls cycles within 7 days of each other regular', () => {
    const a = analyzeCycles(periodsFrom(['2026-08-01', '2026-08-29', '2026-09-27', '2026-10-25', '2026-11-23']), today)
    expect(a.verdict).toBe('deu')
    expect(a.mood).toBe('hon')
    expect(a.avgCycle).toBe(29)
    expect([a.minCycle, a.maxCycle]).toEqual([28, 29])
    expect(a.findings.every((f) => f.level !== 'warn')).toBe(true)
  })
  it('calls a spread over 7 days irregular and suggests habits', () => {
    const a = analyzeCycles(periodsFrom(['2026-07-01', '2026-07-25', '2026-08-30', '2026-09-26']), today)
    expect(a.verdict).toBe('khong-deu')
    expect(a.mood).toBe('lo')
    expect(a.findings.some((f) => /ngủ|căng thẳng/.test(f.text))).toBe(true)
  })
  it('warns about cycles longer than 35 days', () => {
    const a = analyzeCycles(periodsFrom(['2026-05-01', '2026-06-10', '2026-07-20', '2026-08-29']), today)
    expect(a.findings.some((f) => f.level === 'warn' && /35 ngày/.test(f.text))).toBe(true)
  })
  it('warns about cycles shorter than 21 days', () => {
    const a = analyzeCycles(periodsFrom(['2026-10-01', '2026-10-19', '2026-11-06', '2026-11-24']), today)
    expect(a.findings.some((f) => f.level === 'warn' && /21 ngày/.test(f.text))).toBe(true)
  })
  it('warns about periods longer than 7 days', () => {
    const a = analyzeCycles(periodsFrom(['2026-10-01', '2026-10-29', '2026-11-26'], 9), today)
    expect(a.findings.some((f) => f.level === 'warn' && /7 ngày/.test(f.text))).toBe(true)
  })
})

describe('upcomingTodos', () => {
  it('gives dated actions for the next cycle', () => {
    const periods = periodsFrom(['2026-10-07', '2026-11-04', '2026-12-03'])
    const pred = predict(periods, { today: '2026-12-10' })
    const todos = upcomingTodos(pred, '2026-12-10')
    expect(todos.map((t) => t.date)).toEqual([...todos.map((t) => t.date)].sort())
    expect(todos.some((t) => t.date === pred.upcoming[0].start && /băng/.test(t.text))).toBe(true)
    expect(todos.some((t) => t.date === pred.upcoming[0].fertileStart)).toBe(true)
    expect(todos.every((t) => t.date >= '2026-12-10')).toBe(true)
  })
})
