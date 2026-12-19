import { describe, expect, it } from 'vitest'
import { bmi, bmiBand, dailyEnergy, dailyWaterMl, foodTips, healthPhase, weightTrend } from './health'

describe('bmi', () => {
  it('computes kg / m² with one decimal', () => {
    expect(bmi(50, 160)).toBe(19.5)
    expect(bmi(63, 158)).toBe(25.2)
  })
  it('returns null for missing or nonsense input', () => {
    expect(bmi(0, 160)).toBeNull()
    expect(bmi(50, 0)).toBeNull()
    expect(bmi(Number.NaN, 160)).toBeNull()
  })
})

describe('bmiBand (Asia-Pacific cut-offs)', () => {
  it.each([
    [18.4, 'gay', 'lo'],
    [18.5, 'can-doi', 'nu-hoang'],
    [22.9, 'can-doi', 'nu-hoang'],
    [23, 'hoi-tron', 'tinh-nghich'],
    [24.9, 'hoi-tron', 'tinh-nghich'],
    [25, 'tron', 'lo'],
  ])('%s → %s with sticker %s', (v, key, mood) => {
    const b = bmiBand(v)
    expect(b.key).toBe(key)
    expect(b.mood).toBe(mood)
    expect(b.label.length).toBeGreaterThan(0)
    expect(b.message.length).toBeGreaterThan(0)
  })
})

describe('dailyEnergy (Mifflin–St Jeor, female)', () => {
  it('multiplies BMR by activity and rounds to 50 kcal', () => {
    // 10*50 + 6.25*160 - 5*30 - 161 = 1189
    expect(dailyEnergy({ kg: 50, cm: 160, age: 30, activity: 'it' })).toBe(1450) // 1426.8
    expect(dailyEnergy({ kg: 50, cm: 160, age: 30, activity: 'vua' })).toBe(1650) // 1634.9
    expect(dailyEnergy({ kg: 50, cm: 160, age: 30, activity: 'nhieu' })).toBe(1850) // 1843
  })
  it('returns null without a usable age', () => {
    expect(dailyEnergy({ kg: 50, cm: 160, age: 0, activity: 'vua' })).toBeNull()
  })
})

describe('dailyWaterMl', () => {
  it('is 33 ml per kg rounded to 100 ml', () => {
    expect(dailyWaterMl(50)).toBe(1700) // 1650
    expect(dailyWaterMl(60)).toBe(2000) // 1980
  })
})

describe('weightTrend', () => {
  it('is the change from the first to the last weigh-in in the last 30 days', () => {
    const w = [
      { date: '2026-10-01', kg: 55 },
      { date: '2026-11-25', kg: 52 },
      { date: '2026-12-10', kg: 52.6 },
      { date: '2026-12-19', kg: 53 },
    ]
    expect(weightTrend(w, '2026-12-19')).toBe(1)
  })
  it('is null with fewer than two weigh-ins in the window', () => {
    expect(weightTrend([{ date: '2026-12-19', kg: 53 }], '2026-12-19')).toBeNull()
  })
})

describe('healthPhase + foodTips', () => {
  it('maps cycle status to a phase', () => {
    expect(healthPhase({ kind: 'inPeriod', day: 2 }, false)).toBe('period')
    expect(healthPhase({ kind: 'countdown', days: 4 }, false)).toBe('pms')
    expect(healthPhase({ kind: 'countdown', days: 14 }, true)).toBe('fertile')
    expect(healthPhase({ kind: 'countdown', days: 14 }, false)).toBe('normal')
    expect(healthPhase({ kind: 'none' }, false)).toBe('normal')
    expect(healthPhase({ kind: 'late', days: 3 }, false)).toBe('pms')
  })
  it('gives a sticker and three tips per phase, and a water-weight note around the period', () => {
    for (const p of ['period', 'pms', 'fertile', 'normal'] as const) {
      const t = foodTips(p)
      expect(t.tips).toHaveLength(3)
      expect(t.mood).toBeTruthy()
    }
    expect(foodTips('pms').waterNote).toBe(true)
    expect(foodTips('period').waterNote).toBe(true)
    expect(foodTips('normal').waterNote).toBe(false)
  })
})
