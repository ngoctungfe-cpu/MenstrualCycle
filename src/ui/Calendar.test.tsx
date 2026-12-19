import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar, classifyDay } from './Calendar'
import { predict, type Period } from '../domain/cycles'

const periods: Period[] = [{ start: '2026-12-01', end: '2026-12-05', length: 5 }]
const pred = predict(periods)
const logged = new Set(['2026-12-01', '2026-12-02'])

describe('classifyDay', () => {
  it('marks logged period days', () => {
    expect(classifyDay('2026-12-01', logged, pred, '2026-12-10')).toContain('period')
  })
  it('marks predicted period start', () => {
    expect(classifyDay('2026-12-29', logged, pred, '2026-12-10')).toContain('predicted')
  })
  it('marks ovulation and fertile days', () => {
    expect(classifyDay('2026-12-15', logged, pred, '2026-12-10')).toContain('ovulation')
    expect(classifyDay('2026-12-11', logged, pred, '2026-12-10')).toContain('fertile')
  })
  it('marks today', () => {
    expect(classifyDay('2026-12-10', logged, pred, '2026-12-10')).toContain('today')
  })
  it('does not mark a logged day as predicted', () => {
    expect(classifyDay('2026-12-29', new Set(['2026-12-29']), pred, '2026-12-10')).not.toContain('predicted')
  })
})

describe('Calendar', () => {
  it('renders month title and 42 cells, and navigates to next month', async () => {
    render(<Calendar today="2026-12-10" logged={logged} prediction={pred} onSelect={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Tháng 12, 2026' })).toBeInTheDocument()
    expect(screen.getAllByRole('gridcell')).toHaveLength(42)
    await userEvent.click(screen.getByRole('button', { name: 'Tháng sau' }))
    expect(screen.getByRole('heading', { name: 'Tháng 1, 2027' })).toBeInTheDocument()
  })
  it('calls onSelect with the tapped date', async () => {
    let picked = ''
    render(<Calendar today="2026-12-10" logged={logged} prediction={pred} onSelect={(d) => (picked = d)} />)
    await userEvent.click(screen.getByRole('button', { name: /^15 tháng 12/ }))
    expect(picked).toBe('2026-12-15')
  })
})

describe('Calendar moods', () => {
  it('shows the mood under a logged day', () => {
    render(<Calendar today="2026-12-10" logged={logged} prediction={pred} onSelect={() => {}}
      moods={new Map([['2026-12-02', 'Cáu gắt']])} />)
    expect(screen.getByRole('img', { name: 'Cáu gắt' })).toBeInTheDocument()
  })
})
