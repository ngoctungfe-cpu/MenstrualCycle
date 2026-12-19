import { describe, expect, it } from 'vitest'
import { MOODS, moodByLabel, mascotFor, cyclePosition } from './mood'
import { predict, type Period } from './cycles'
import { addDays } from './dates'

const p = (start: string, length = 5): Period => ({ start, end: addDays(start, length - 1), length })

describe('moods', () => {
  it('has 6 sticker moods with emoji fallbacks', () => {
    expect(MOODS.map((m) => m.key)).toEqual(['hon', 'tinh-nghich', 'cau', 'nu-hoang', 'lo', 'khoc'])
    expect(MOODS.every((m) => m.emoji && m.label)).toBe(true)
  })
  it('maps legacy v1 labels', () => {
    expect(moodByLabel('Vui')?.key).toBe('hon')
    expect(moodByLabel('Buồn')?.key).toBe('khoc')
    expect(moodByLabel('Cáu gắt')?.key).toBe('cau')
    expect(moodByLabel('Lo âu')?.key).toBe('lo')
    expect(moodByLabel('Bình thường')?.key).toBe('tinh-nghich')
    expect(moodByLabel('???')).toBeUndefined()
    expect(moodByLabel(undefined)).toBeUndefined()
  })
})

describe('mascotFor', () => {
  const periods = [p('2026-11-01'), p('2026-11-29')]
  const pred = predict(periods, { today: '2026-12-01' })
  // next start 2026-12-27, ovulation 12-13, fertile 12-08..12-14
  it('in period → queen', () => expect(mascotFor('2026-12-01', periods, pred)).toBe('nu-hoang'))
  it('fertile window → cheeky', () => expect(mascotFor('2026-12-10', periods, pred)).toBe('tinh-nghich'))
  it('regular, far away → kiss', () => expect(mascotFor('2026-12-18', periods, pred)).toBe('hon'))
  it('PMS 1-5 days before → angry', () => {
    expect(mascotFor('2026-12-22', periods, pred)).toBe('cau')
    expect(mascotFor('2026-12-26', periods, pred)).toBe('cau')
  })
  it('due today → angry', () => expect(mascotFor('2026-12-27', periods, pred)).toBe('cau'))
  it('late 1-6 days → worried', () => {
    expect(mascotFor('2026-12-28', periods, pred)).toBe('lo')
    expect(mascotFor('2027-01-02', periods, pred)).toBe('lo')
  })
  it('late 7+ days → crying', () => expect(mascotFor('2027-01-03', periods, pred)).toBe('khoc'))
  it('no data → kiss', () => expect(mascotFor('2026-12-01', [], predict([]))).toBe('hon'))
})

describe('cyclePosition', () => {
  const periods = [p('2026-11-01'), p('2026-11-29')]
  const pred = predict(periods, { today: '2026-12-08' })
  it('day since last start, 1-based, with avg length', () => {
    expect(cyclePosition('2026-12-08', periods, pred)).toEqual({ day: 10, length: 28 })
  })
  it('null without periods', () => expect(cyclePosition('2026-12-08', [], predict([]))).toBeNull())
  it('keeps counting when late', () => {
    expect(cyclePosition('2027-01-05', periods, pred)).toEqual({ day: 38, length: 28 })
  })
})
