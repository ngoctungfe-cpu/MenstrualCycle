import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CycleRing } from './CycleRing'

describe('CycleRing', () => {
  it('labels the position in the cycle', () => {
    render(<CycleRing position={{ day: 10, length: 28 }} periodLength={5} fertile={{ start: 10, end: 16 }}>x</CycleRing>)
    expect(screen.getByRole('img', { name: 'Ngày 10 / 28 của chu kỳ' })).toBeInTheDocument()
  })
  it('renders without data', () => {
    render(<CycleRing position={null} periodLength={5} fertile={null}>x</CycleRing>)
    expect(screen.getByRole('img', { name: 'Chưa có dữ liệu chu kỳ' })).toBeInTheDocument()
  })
})
