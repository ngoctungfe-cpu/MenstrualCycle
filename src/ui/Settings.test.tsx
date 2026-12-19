import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Settings } from './Settings'
import { needsBackupReminder } from '../db/backup'
import { db, saveDay } from '../db/db'

afterEach(() => vi.restoreAllMocks())

beforeEach(async () => {
  await db.days.clear()
  await db.settings.clear()
})

describe('needsBackupReminder', () => {
  const base = { id: 'main' as const, lockEnabled: false }
  it('never backed up with data', () => expect(needsBackupReminder(base, '2026-12-19', true)).toBe(true))
  it('29 days ago', () => expect(needsBackupReminder({ ...base, lastBackupAt: '2026-11-20' }, '2026-12-19', true)).toBe(false))
  it('30 days ago', () => expect(needsBackupReminder({ ...base, lastBackupAt: '2026-11-19' }, '2026-12-19', true)).toBe(true))
  it('no data', () => expect(needsBackupReminder(base, '2026-12-19', false)).toBe(false))
})

describe('Settings', () => {
  it('shows the disclaimer verbatim', () => {
    render(<Settings onClose={() => {}} />)
    expect(screen.getByText('Dự đoán chỉ mang tính tham khảo, không dùng để tránh thai.')).toBeInTheDocument()
  })
  it('shows an error for a bad backup file and keeps data', async () => {
    await saveDay({ date: '2026-12-01', period: true, symptoms: [] })
    render(<Settings onClose={() => {}} />)
    const file = new File(['{"foo":1}'], 'x.json', { type: 'application/json' })
    await userEvent.upload(screen.getByLabelText('Nhập file sao lưu'), file)
    expect(await screen.findByRole('alert')).toHaveTextContent('File sao lưu không hợp lệ')
    expect(await db.days.count()).toBe(1)
  })
  it('asks before replacing data with an imported file', async () => {
    await saveDay({ date: '2026-12-01', period: true, symptoms: [] })
    render(<Settings onClose={() => {}} />)
    const json = JSON.stringify({ app: 'period-tracker', version: 1, days: [] })
    await userEvent.upload(screen.getByLabelText('Nhập file sao lưu'), new File([json], 'b.json'))
    expect(await screen.findByText('Thay toàn bộ dữ liệu hiện tại bằng 0 ngày trong file?')).toBeInTheDocument()
    expect(await db.days.count()).toBe(1)
    await userEvent.click(screen.getByRole('button', { name: 'Thay dữ liệu' }))
    expect(await screen.findByText('Đã nhập 0 ngày.')).toBeInTheDocument()
    expect(await db.days.count()).toBe(0)
  })
})

describe('export via share sheet', () => {
  it('records the backup only when sharing completes', async () => {
    Object.assign(navigator, { canShare: () => true, share: async () => {} })
    render(<Settings onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Xuất file sao lưu' }))
    expect(await screen.findByText(/Đã sao lưu/)).toBeInTheDocument()
    expect((await db.settings.get('main'))?.lastBackupAt).toBeDefined()
  })
  it('does not record a backup when the share sheet is cancelled', async () => {
    Object.assign(navigator, {
      canShare: () => true,
      share: async () => { throw new DOMException('cancel', 'AbortError') },
    })
    render(<Settings onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Xuất file sao lưu' }))
    await new Promise((r) => setTimeout(r, 50))
    expect((await db.settings.get('main'))?.lastBackupAt).toBeUndefined()
    expect(screen.queryByText(/Đã sao lưu/)).toBeNull()
  })
})

describe('water reminders', () => {
  it('shows the code to send after enabling notifications', async () => {
    const push = await import('../push/subscribe')
    vi.spyOn(push, 'pushSupported').mockReturnValue(true)
    vi.spyOn(push, 'isStandalone').mockReturnValue(true)
    vi.spyOn(push, 'enablePush').mockResolvedValue('{"endpoint":"https://push.example/x"}')
    render(<Settings onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Bật nhắc uống nước' }))
    expect(await screen.findByLabelText('Mã thông báo')).toHaveValue('{"endpoint":"https://push.example/x"}')
  })
  it('tells her to open from the Home Screen first', async () => {
    const push = await import('../push/subscribe')
    vi.spyOn(push, 'pushSupported').mockReturnValue(true)
    vi.spyOn(push, 'isStandalone').mockReturnValue(false)
    render(<Settings onClose={() => {}} />)
    expect(screen.getByText(/Mở app từ màn hình chính/)).toBeInTheDocument()
  })
})

describe('water reminders in Safari on iOS', () => {
  it('shows the Home Screen hint even when push is unavailable in the browser tab', async () => {
    const push = await import('../push/subscribe')
    vi.spyOn(push, 'pushSupported').mockReturnValue(false)
    vi.spyOn(push, 'isStandalone').mockReturnValue(false)
    render(<Settings onClose={() => {}} />)
    expect(screen.getByText(/Mở app từ màn hình chính/)).toBeInTheDocument()
  })
  it('explains the iOS version requirement when installed but unsupported', async () => {
    const push = await import('../push/subscribe')
    vi.spyOn(push, 'pushSupported').mockReturnValue(false)
    vi.spyOn(push, 'isStandalone').mockReturnValue(true)
    render(<Settings onClose={() => {}} />)
    expect(screen.getByText(/iOS 16.4/)).toBeInTheDocument()
  })
})
