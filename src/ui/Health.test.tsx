import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Health } from './Health'
import { db, getSettings, saveWeight, updateSettings } from '../db/db'

beforeEach(async () => {
  await db.weights.clear()
  await db.settings.clear()
})

const renderHealth = (phase: 'period' | 'pms' | 'fertile' | 'normal' = 'normal') =>
  render(<Health today="2026-12-19" phase={phase} onClose={() => {}} />)

describe('Health', () => {
  it('asks for height and weight before showing results', async () => {
    renderHealth()
    expect(await screen.findByText(/Nhập chiều cao và cân nặng/)).toBeInTheDocument()
  })

  it('saves profile and weight, then shows the BMI band with its sticker, energy and water', async () => {
    renderHealth()
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Chiều cao (cm)'), '160')
    await user.type(screen.getByLabelText('Năm sinh'), '1996')
    await user.click(screen.getByRole('button', { name: 'Vừa phải' }))
    await user.type(screen.getByLabelText('Cân nặng hôm nay (kg)'), '50')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    const result = await screen.findByRole('region', { name: 'Thể trạng' })
    expect(within(result).getByText('Cân đối')).toBeInTheDocument()
    expect(within(result).getByRole('img', { name: 'Nữ hoàng' })).toBeInTheDocument()
    expect(within(result).getByText('19,5')).toBeInTheDocument()
    // age 30: 1189 * 1.375 = 1634.9 → 1650
    expect(within(result).getByText(/1650 kcal/)).toBeInTheDocument()
    expect(within(result).getByText(/1,7 lít/)).toBeInTheDocument()
    expect(await db.weights.get('2026-12-19')).toEqual({ date: '2026-12-19', kg: 50 })
    expect((await getSettings()).heightCm).toBe(160)
  })

  it('rejects an impossible weight with a clear message', async () => {
    await updateSettings({ heightCm: 160 })
    renderHealth()
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Cân nặng hôm nay (kg)'), '5')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText('Cân nặng chưa hợp lệ')).toBeInTheDocument()
  })

  it('hides the numbers when "Ẩn số cân" is on, but keeps the gentle label', async () => {
    await updateSettings({ heightCm: 160, hideWeight: true })
    await saveWeight('2026-12-19', 50)
    renderHealth()
    const result = await screen.findByRole('region', { name: 'Thể trạng' })
    expect(within(result).getByText('Cân đối')).toBeInTheDocument()
    expect(within(result).queryByText('19,5')).toBeNull()
    expect(screen.queryByText(/50 kg/)).toBeNull()
    expect(screen.queryByText(/lít/)).toBeNull()
    expect(screen.queryByText(/kcal/)).toBeNull()
  })

  it('shows food tips for the current phase with the water-weight note before the period', async () => {
    renderHealth('pms')
    const tips = await screen.findByRole('region', { name: 'Ăn gì hôm nay' })
    expect(within(tips).getByText('Sắp tới kỳ')).toBeInTheDocument()
    expect(within(tips).getByText(/tăng 1–2 kg/)).toBeInTheDocument()
  })

  it('ignores weigh-ins dated after today', async () => {
    await updateSettings({ heightCm: 160 })
    await saveWeight('2026-12-19', 50)
    await saveWeight('2027-01-05', 70)
    renderHealth()
    const result = await screen.findByRole('region', { name: 'Thể trạng' })
    expect(within(result).getByText('Cân đối')).toBeInTheDocument()
  })
})
