import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Header } from './Header'

const pred = { avgCycle: 28, avgPeriod: 5, upcoming: [] }

describe('Header', () => {
  it('in period', () => {
    render(<Header status={{ kind: 'inPeriod', day: 3 }} prediction={pred} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Ngày thứ 3 của kỳ kinh')
  })
  it('countdown with banner when close', () => {
    render(<Header status={{ kind: 'countdown', days: 2 }} prediction={pred} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Còn 2 ngày đến kỳ tiếp theo')
    expect(screen.getByRole('status')).toHaveTextContent('Còn 2 ngày đến kỳ')
  })
  it('no banner when far', () => {
    render(<Header status={{ kind: 'countdown', days: 10 }} prediction={pred} />)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('countdown zero', () => {
    render(<Header status={{ kind: 'countdown', days: 0 }} prediction={pred} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Kỳ kinh dự kiến bắt đầu hôm nay')
  })
  it('late', () => {
    render(<Header status={{ kind: 'late', days: 4 }} prediction={pred} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Trễ 4 ngày so với dự kiến')
  })
  it('none', () => {
    render(<Header status={{ kind: 'none' }} prediction={pred} />)
    expect(screen.getByRole('heading')).toHaveTextContent('Chạm vào một ngày để ghi kỳ kinh')
  })
})

describe('Header mascot', () => {
  it('tapping the sticker shows hearts and a new sweet message', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    const { container } = render(<Header status={{ kind: 'countdown', days: 10 }} prediction={pred} today="2026-12-19" mood="hon" />)
    const before = container.querySelector('.hero-msg')!.textContent
    await userEvent.click(screen.getByRole('button', { name: 'Chạm vào sticker' }))
    expect(container.querySelector('.hero-msg')!.textContent).not.toBe(before)
    expect(container.querySelectorAll('.heart').length).toBeGreaterThan(0)
  })
})
