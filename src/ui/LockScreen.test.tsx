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
