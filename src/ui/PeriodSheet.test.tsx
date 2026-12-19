import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PeriodSheet } from './PeriodSheet'
import { db } from '../db/db'

beforeEach(async () => { await db.days.clear() })

const setDate = (v: string) => fireEvent.change(screen.getByLabelText('Ngày bắt đầu'), { target: { value: v } })

describe('PeriodSheet', () => {
  it('saves a whole period from a start date and a length', async () => {
    render(<PeriodSheet today="2026-12-19" onClose={() => {}} />)
    setDate('2026-12-03')
    await userEvent.click(screen.getByRole('button', { name: '4 ngày' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    expect((await db.days.toArray()).map((d) => d.date)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
  })

  it('stays open and suggests the month before, so older months are quick to add', async () => {
    render(<PeriodSheet today="2026-12-19" onClose={() => {}} />)
    setDate('2026-12-03')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    const list = await screen.findByRole('list', { name: 'Các kỳ đã ghi' })
    expect(await within(list).findByText(/03\/12\/2026/)).toBeInTheDocument()
    expect((screen.getByLabelText('Ngày bắt đầu') as HTMLInputElement).value).toBe('2026-11-05')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    expect(await within(list).findByText(/05\/11\/2026/)).toBeInTheDocument()
  })

  it('accepts dates many months back but not in the future', async () => {
    render(<PeriodSheet today="2026-12-19" onClose={() => {}} />)
    setDate('2025-06-10')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    expect(await db.days.get('2025-06-10')).toBeTruthy()
    setDate('2026-12-25')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Chọn ngày từ hôm nay trở về trước nhé')
  })

  it('deletes a recorded period', async () => {
    render(<PeriodSheet today="2026-12-19" onClose={() => {}} />)
    setDate('2026-12-03')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Xoá kỳ 03/12/2026' }))
    expect(await db.days.count()).toBe(5)
    await userEvent.click(await screen.findByRole('button', { name: 'Chắc chắn xoá kỳ 03/12/2026' }))
    expect(await db.days.count()).toBe(0)
  })
})

describe('PeriodSheet celebration', () => {
  it('bursts hearts after saving', async () => {
    const { container } = render(<PeriodSheet today="2026-12-19" onClose={() => {}} />)
    setDate('2026-12-03')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kỳ này' }))
    await screen.findByText(/Đã ghi kỳ/)
    expect(container.querySelectorAll('.heart').length).toBeGreaterThan(0)
  })
})
