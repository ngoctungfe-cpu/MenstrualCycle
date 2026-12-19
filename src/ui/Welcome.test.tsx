import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Welcome } from './Welcome'

describe('Welcome', () => {
  it('greets her and enters the app', async () => {
    const onEnter = vi.fn()
    render(<Welcome mood="hon" today="2026-12-19" stickers={{ hon: 'data:image/png;base64,AA' }} onEnter={onEnter} onUnlock={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Vợ iu của Tùng' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Vui' })).toHaveAttribute('src', 'data:image/png;base64,AA')
    await userEvent.click(screen.getByRole('button', { name: 'Vào thôi' }))
    expect(onEnter).toHaveBeenCalled()
  })
  it('asks for the passcode when stickers are still locked', async () => {
    const onUnlock = vi.fn(async () => {})
    render(<Welcome mood="hon" today="2026-12-19" onEnter={vi.fn()} onUnlock={onUnlock} />)
    expect(screen.getByText('😘')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Mật mã'), '12345678')
    await userEvent.click(screen.getByRole('button', { name: 'Mở sticker' }))
    expect(onUnlock).toHaveBeenCalledWith('12345678')
  })
  it('shows the error when the passcode is wrong', async () => {
    const onUnlock = vi.fn(async () => { throw new Error('Mật mã chưa đúng') })
    render(<Welcome mood="hon" today="2026-12-19" onEnter={vi.fn()} onUnlock={onUnlock} />)
    await userEvent.type(screen.getByLabelText('Mật mã'), '1')
    await userEvent.click(screen.getByRole('button', { name: 'Mở sticker' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật mã chưa đúng')
  })
})

describe('Welcome with photos', () => {
  it('shows wedding photos and days married', () => {
    render(<Welcome mood="hon" today="2026-12-19" onEnter={vi.fn()} onUnlock={vi.fn()}
      stickers={{ hon: 'data:s', 'photo:1': 'data:p1', 'photo:2': 'data:p2', 'meta:wedding': '2026-10-01', 'meta:met': '2018-12-31' }} />)
    expect(screen.getAllByRole('img', { name: /Ảnh kỷ niệm/ })).toHaveLength(2)
    expect(screen.getByText('Bên nhau 2.911 ngày ❤️')).toBeInTheDocument()
    expect(screen.getByText('Cưới được 80 ngày 💍')).toBeInTheDocument()
    expect(screen.getByText('Còn 12 ngày nữa là kỷ niệm 8 năm quen nhau 🎉')).toBeInTheDocument()
  })
})
