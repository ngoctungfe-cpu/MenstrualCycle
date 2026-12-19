import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useCountUp } from './useCountUp'

describe('useCountUp', () => {
  it('shows the final number straight away when motion is reduced', () => {
    expect(renderHook(() => useCountUp('13')).result.current).toBe('13')
  })
  it('passes non-numbers through', () => {
    expect(renderHook(() => useCountUp(undefined)).result.current).toBeUndefined()
  })
})
