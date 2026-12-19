import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Insights } from './Insights'
import { findPeriods, predict } from '../domain/cycles'
import { addDays } from '../domain/dates'

const periods = findPeriods(['2026-09-08', '2026-10-06', '2026-11-04', '2026-12-03'].flatMap((s) => [0, 1, 2, 3, 4].map((i) => addDays(s, i))))
const today = '2026-12-19'

describe('Insights', () => {
  it('shows the verdict with its sticker, stats and dated to-dos', () => {
    render(<Insights periods={periods} prediction={predict(periods, { today })} today={today} />)
    const card = screen.getByRole('region', { name: 'Phân tích chu kỳ' })
    expect(within(card).getByText('Chu kỳ đều')).toBeInTheDocument()
    expect(within(card).getByRole('img', { name: 'Vui' })).toBeInTheDocument()
    expect(within(card).getByText(/29 ngày/)).toBeInTheDocument()
    expect(within(card).getByRole('list', { name: 'Sắp tới nên làm' })).toBeInTheDocument()
  })
})
