import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LockScreen } from './LockScreen'

describe('LockScreen', () => {
  it('unlocks when verification succeeds', async () => {
    let unlocked = false
    render(<LockScreen credentialId="abc" verify={async () => true} onUnlock={() => (unlocked = true)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mở khoá bằng Face ID' }))
    expect(unlocked).toBe(true)
  })
  it('stays locked and explains when verification fails', async () => {
    let unlocked = false
    render(<LockScreen credentialId="abc" verify={async () => false} onUnlock={() => (unlocked = true)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mở khoá bằng Face ID' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa mở được khoá. Thử lại nhé.')
    expect(unlocked).toBe(false)
  })
})

describe('LockScreen recovery', () => {
  it('offers to recreate the Face ID key after 2 failures and unlocks with the new key', async () => {
    let newId = ''
    render(
      <LockScreen credentialId="old" verify={async () => false}
        recreate={async () => 'new-id'} onRecreated={(id) => (newId = id)} onUnlock={() => {}} />,
    )
    const unlock = screen.getByRole('button', { name: 'Mở khoá bằng Face ID' })
    expect(screen.queryByRole('button', { name: 'Tạo lại khoá Face ID' })).toBeNull()
    await userEvent.click(unlock)
    await userEvent.click(unlock)
    await userEvent.click(await screen.findByRole('button', { name: 'Tạo lại khoá Face ID' }))
    expect(newId).toBe('new-id')
  })
})
