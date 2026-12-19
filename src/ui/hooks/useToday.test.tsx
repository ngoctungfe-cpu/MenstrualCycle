import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useToday } from './useToday'

afterEach(() => vi.useRealTimers())

describe('useToday', () => {
  it('refreshes when the app becomes visible on a new day', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 19, 23, 50))
    const { result } = renderHook(() => useToday())
    expect(result.current).toBe('2026-12-19')
    vi.setSystemTime(new Date(2026, 11, 20, 8, 0))
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(result.current).toBe('2026-12-20')
  })
  it('refreshes at midnight while open', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 19, 23, 59, 0))
    const { result } = renderHook(() => useToday())
    act(() => { vi.advanceTimersByTime(61_000) })
    expect(result.current).toBe('2026-12-20')
  })
})
