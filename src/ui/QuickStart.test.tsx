import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QuickStart } from './QuickStart'
import { db } from '../db/db'

beforeEach(() => db.days.clear())

describe('QuickStart', () => {
  it('fills the last period from a start date and length', async () => {
    const onDone = vi.fn()
    render(<QuickStart today="2026-12-19" onDone={onDone} />)
    fireEvent.change(screen.getByLabelText('Ngày bắt đầu kỳ gần nhất'), { target: { value: '2026-12-01' } })
    await userEvent.click(screen.getByRole('button', { name: '4 ngày' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu và bắt đầu' }))
    const days = await db.days.orderBy('date').toArray()
    expect(days.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'])
    expect(days.every((d) => d.period)).toBe(true)
    expect(onDone).toHaveBeenCalled()
  })
  it('rejects a start date in the future', async () => {
    render(<QuickStart today="2026-12-19" onDone={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Ngày bắt đầu kỳ gần nhất'), { target: { value: '2026-12-25' } })
    await userEvent.click(screen.getByRole('button', { name: 'Lưu và bắt đầu' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Chọn một ngày trong quá khứ nhé')
    expect(await db.days.count()).toBe(0)
  })
  it('can be skipped', async () => {
    const onDone = vi.fn()
    render(<QuickStart today="2026-12-19" onDone={onDone} />)
    await userEvent.click(screen.getByRole('button', { name: 'Để sau' }))
    expect(onDone).toHaveBeenCalled()
  })
})

describe('QuickStart empty date', () => {
  it('asks to pick a date when empty', async () => {
    render(<QuickStart today="2026-12-19" onDone={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Ngày bắt đầu kỳ gần nhất'), { target: { value: '' } })
    await userEvent.click(screen.getByRole('button', { name: 'Lưu và bắt đầu' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Chọn ngày bắt đầu nhé')
  })
})
