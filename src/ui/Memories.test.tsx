import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Memories } from './Memories'

describe('Memories', () => {
  it('renders nothing without photos', () => {
    const { container } = render(<Memories photos={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('opens a photo full screen and closes it', async () => {
    render(<Memories photos={['data:a', 'data:b']} />)
    await userEvent.click(screen.getByRole('button', { name: 'Xem ảnh kỷ niệm 2' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Đóng ảnh' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
