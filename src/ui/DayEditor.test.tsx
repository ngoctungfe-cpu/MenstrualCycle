import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DayEditor } from './DayEditor'
import { db } from '../db/db'

beforeEach(() => db.days.clear())

describe('DayEditor', () => {
  it('saves period, flow and symptoms', async () => {
    let closed = false
    render(<DayEditor date="2026-12-10" onClose={() => (closed = true)} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Thứ Năm, 10 tháng 12')
    await userEvent.click(screen.getByRole('switch', { name: 'Có kinh' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nhiều' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mụn' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await db.days.get('2026-12-10')).toEqual({
      date: '2026-12-10', period: true, flow: 'heavy', symptoms: ['Mụn'], mood: undefined, note: undefined,
    })
    expect(closed).toBe(true)
  })
})

describe('DayEditor moods', () => {
  it('saves a sticker mood by label', async () => {
    render(<DayEditor date="2026-12-11" onClose={() => {}} stickers={{ 'nu-hoang': 'data:x' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Nữ hoàng' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect((await db.days.get('2026-12-11'))?.mood).toBe('Nữ hoàng')
  })
})
