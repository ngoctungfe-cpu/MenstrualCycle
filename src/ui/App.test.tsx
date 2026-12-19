import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { db, saveDay } from '../db/db'

beforeEach(async () => {
  await db.days.clear()
  await db.settings.clear()
  await db.media.clear()
})

describe('App', () => {
  it('opens on the welcome screen, then the calendar', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Vợ iu của Tùng' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vào thôi' }))
    expect(await screen.findByRole('heading', { name: 'Bắt đầu nhanh' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Để sau' }))
    expect(await screen.findByRole('button', { name: 'Ghi hôm nay' })).toBeInTheDocument()
  })

  it('opens the health page from the top bar and comes back', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Vào thôi' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Sức khoẻ' }))
    expect(await screen.findByRole('region', { name: 'Ăn gì hôm nay' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(await screen.findByRole('button', { name: 'Ghi hôm nay' })).toBeInTheDocument()
  })

  it('records a whole period from the dock and shows the analysis', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Vào thôi' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Ghi kỳ kinh' }))
    expect(await screen.findByRole('dialog', { name: 'Ghi kỳ kinh' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Phân tích chu kỳ' })).toBeInTheDocument()
  })

  it('keeps the backup reminder off the home screen, as a dot on the settings button', async () => {
    await saveDay({ date: '2026-12-01', period: true, symptoms: [] })
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Vào thôi' }))
    expect(await screen.findByRole('button', { name: 'Cài đặt, chưa sao lưu' })).toBeInTheDocument()
    expect(screen.queryByText(/Chạm để sao lưu/)).toBeNull()
  })
})
