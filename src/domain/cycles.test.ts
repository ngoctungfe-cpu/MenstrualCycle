import { describe, expect, it } from 'vitest'
import { cycleStatus, findPeriods, predict, type Period } from './cycles'
import { addDays } from './dates'

const p = (start: string, length = 5): Period => ({ start, end: addDays(start, length - 1), length })

describe('findPeriods', () => {
  it('merges a 1-day gap and splits separate periods', () => {
    const r = findPeriods(['2026-01-30', '2026-01-01', '2026-01-02', '2026-01-04'])
    expect(r).toHaveLength(2)
    expect(r[0]).toEqual({ start: '2026-01-01', end: '2026-01-04', length: 4 })
    expect(r[1]).toEqual({ start: '2026-01-30', end: '2026-01-30', length: 1 })
  })
  it('returns empty for no days', () => {
    expect(findPeriods([])).toEqual([])
  })
})

describe('predict', () => {
  it('uses defaults and no upcoming when no data', () => {
    expect(predict([])).toEqual({ avgCycle: 28, avgPeriod: 5, upcoming: [] })
  })
  it('one period uses default cycle', () => {
    const r = predict([p('2026-01-01')])
    expect(r.avgCycle).toBe(28)
    expect(r.upcoming).toHaveLength(3)
    expect(r.upcoming[0]).toEqual({
      start: '2026-01-29', end: '2026-02-02',
      ovulation: '2026-01-15', fertileStart: '2026-01-10', fertileEnd: '2026-01-16',
    })
    expect(r.upcoming[1].start).toBe('2026-02-26')
  })
  it('averages cycles and rounds', () => {
    const r = predict([p('2026-01-01'), p('2026-01-31'), p('2026-03-01')])
    expect(r.avgCycle).toBe(30)
    expect(r.upcoming[0].start).toBe('2026-03-31')
  })
  it('ignores outlier cycles', () => {
    const r = predict([p('2026-01-01'), p('2026-01-31'), p('2026-04-11')])
    expect(r.avgCycle).toBe(30)
  })
  it('averages only the last 6 cycles', () => {
    const starts = ['2026-01-01', '2026-01-21']
    let s = '2026-01-21'
    for (let i = 0; i < 6; i++) { s = addDays(s, 30); starts.push(s) }
    expect(predict(starts.map((x) => p(x))).avgCycle).toBe(30)
  })
  it('averages period length', () => {
    expect(predict([p('2026-01-01', 4), p('2026-01-29', 6), p('2026-02-26', 7)]).avgPeriod).toBe(6)
  })
})

describe('cycleStatus', () => {
  const periods = [p('2026-01-01')]
  const pred = predict(periods)
  it('inside a logged period', () => {
    expect(cycleStatus('2026-01-03', periods, pred)).toEqual({ kind: 'inPeriod', day: 3 })
  })
  it('countdown to next period', () => {
    expect(cycleStatus('2026-01-27', periods, pred)).toEqual({ kind: 'countdown', days: 2 })
  })
  it('late when past predicted start', () => {
    expect(cycleStatus('2026-01-31', periods, pred)).toEqual({ kind: 'late', days: 2 })
  })
  it('none without data', () => {
    expect(cycleStatus('2026-01-03', [], predict([]))).toEqual({ kind: 'none' })
  })
})

describe('review fixes', () => {
  it('late period reports late kind instead of negative countdown', () => {
    const periods = [p('2026-10-01'), p('2026-10-29')]
    expect(cycleStatus('2026-12-05', periods, predict(periods))).toEqual({ kind: 'late', days: 9 })
  })
  it('ongoing period does not pull down avgPeriod', () => {
    const periods = [p('2026-10-01'), p('2026-10-29'), p('2026-11-26', 1)]
    expect(predict(periods, { today: '2026-11-26' }).avgPeriod).toBe(5)
  })
  it('periods after today are ignored for prediction', () => {
    const periods = [p('2026-10-01'), p('2026-10-29'), p('2027-01-20')]
    const r = predict(periods, { today: '2026-12-19' })
    expect(r.upcoming[0].start).toBe('2026-11-26')
  })
})
