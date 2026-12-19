import { describe, expect, it } from 'vitest'
import { addDays, diffDays, monthGrid } from './dates'

describe('dates', () => {
  it('addDays crosses year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('addDays across DST change does not drift', () => {
    expect(addDays('2026-03-28', 7)).toBe('2026-04-04')
    expect(addDays('2026-10-24', 7)).toBe('2026-10-31')
  })
  it('addDays supports negative', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('diffDays is b minus a', () => {
    expect(diffDays('2026-02-01', '2026-03-01')).toBe(28)
    expect(diffDays('2026-03-01', '2026-02-01')).toBe(-28)
  })
  it('monthGrid has 42 Monday-first cells', () => {
    const g = monthGrid(2026, 11)
    expect(g).toHaveLength(42)
    expect(g[0]).toBe('2026-11-30')
    expect(g).toContain('2026-12-31')
  })
})
